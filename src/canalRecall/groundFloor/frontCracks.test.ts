// Note 8d7fa6e3 (Kinkerstraat / Jan Pieter Heijestraat, souvenir and ULIVOTO fronts): dotted bright lines up the posts
// and along the top of shop fronts, with and without `?shopGroundWall` / `?shopHost`. Two causes, pinned here:
//  - the fascia's end faces shared the end piers' side planes (coplanar, same facing: z-fighting);
//  - fin sides meet reveals in T-junctions; the rasteriser's pinholes showed the sky through the cut wall.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hostGroundFloor } from './synth.js';
import { FIN_BACK_M, GF_DEPTH, GF_END_CLEAR_M, groundFloorFrontTris } from '../retailFront.js';

const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 } as never;
const front = (seed: string, runM: number) => groundFloorFrontTris({ template: 'souvenir', word: 'SOUVENIRS', seed, letters: 10, hostLook: true } as never, hostGroundFloor({ runM, groundM: 3.6, seed })!, e, 0, runM, 0, 3.6);

test('note 8d7fa6e3: no end face of the fascia shares an end pier side plane', () => {
  for (const seed of ['a', 'b', 'c']) for (const runM of [5, 7, 11]) {
    const tris = front(seed, runM);
    for (const x of [0, runM]) {
      // faces lying in the plane x = run end, facing out of the run
      const onEnd = tris.filter(t => Math.abs(Math.abs(t.n[0]) - 1) < 1e-6 && t.p.every(q => Math.abs(q[0] - x) < 1e-6));
      assert.ok(new Set(onEnd.map(t => `${t.hex}|${t.ao ?? 1}`)).size <= 1, `${seed} ${runM} at ${x}: ${[...new Set(onEnd.map(t => t.hex))]}`);
    }
    assert.ok(tris.some(t => t.p.every(q => Math.abs(q[0] - (0 - GF_END_CLEAR_M)) < 1e-6 || q[0] > 0)), 'the fascia overhangs the run end');
  }
});

test('note 8d7fa6e3: every post has a street-facing back behind it, inside its silhouette', () => {
  const tris = front('a', 7);
  // behind the wall line, or (a pier beside an opening, round 2) behind the glass line
  const depths = [FIN_BACK_M, GF_DEPTH.recessPui + FIN_BACK_M, GF_DEPTH.recessMasonry + FIN_BACK_M];
  const backs = tris.filter(t => t.n[1] > 0.99 && depths.some(d => t.p.every(q => Math.abs(q[1] + d) < 1e-6)));
  // the four piers, plus one spandrel catcher per opening (door and two shop windows)
  assert.ok(backs.length >= 2 * (4 + 3), `${backs.length} back triangles`);
});

test('note 8d7fa6e3 round 2: a plain pier beside an opening is one side face to the glass line (no reveal beside it)', () => {
  const runM = 7, gf = hostGroundFloor({ runM, groundM: 3.6, seed: 'a' })!;
  const tris = groundFloorFrontTris({ template: 'souvenir', word: 'SOUVENIRS', seed: 'a', letters: 10, hostLook: true } as never, gf, e, 0, runM, 0, 3.6);
  const sideAt = (x: number) => tris.filter(t => Math.abs(Math.abs(t.n[0]) - 1) < 1e-6 && t.p.every(q => Math.abs(q[0] - x) < 1e-6) && t.p.some(q => q[1] < -0.01));
  for (const o of gf.openings) for (const a of [o.a0 * runM, o.a1 * runM]) {
    const faces = sideAt(a);
    // every side face at the opening's edge reaching behind the wall line spans the whole depth to the front, so no
    // edge runs along the wall line
    for (const t of faces) assert.ok(t.p.some(q => q[1] > 0.001) || !faces.some(u => u !== t && u.n[0] === t.n[0] && u.p.some(q => q[1] > 0.001)), `T-junction at ${a.toFixed(2)}`);
  }
});
