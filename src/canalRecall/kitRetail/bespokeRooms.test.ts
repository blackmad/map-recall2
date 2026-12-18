// Bespoke rooms (lane 2d-m): the flag, the opening geometry, the ground lift's measure, and a real chunk end to end.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three';
import {
  BESPOKE_ROOM, BESPOKE_ROOMS_DEFAULT, bakedRoomBehind, bespokeRoomsEnabled, cutWallTriangle, dropTriangles, facadeTri,
  glassStreaks, installBespokeRooms, planBespokeOpenings, roomParts, subtractConvex, type BespokeOpening, type P2, type V3,
} from './bespokeRooms.ts';
import { bespokeRoomLocalTris } from './bespokeRoomFurnish.ts';
import { dressBespokeRooms } from './bespokeRoomsThree.ts';
import { groundVertices, separatePands } from '../ownGround/chunkBases.ts';
import { loadGlb } from '../glbRaster/load.ts';

test('flag: on by default, ?bespokeRooms=0 or BESPOKE_ROOMS=0 turns it off', () => {
  assert.equal(BESPOKE_ROOMS_DEFAULT, true);
  assert.equal(bespokeRoomsEnabled('', undefined), true);
  assert.equal(bespokeRoomsEnabled('?engine=own&bespokeRooms=0', undefined), false);
  assert.equal(bespokeRoomsEnabled('?bespokeRooms=1', '0'), true);
  assert.equal(bespokeRoomsEnabled(null, '0'), false);
});

const area = (p: readonly P2[]) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return Math.abs(a / 2); };

test('subtractConvex: a square less an inner square leaves the frame', () => {
  const outer: P2[] = [[0, 0], [4, 0], [4, 4], [0, 4]], inner: P2[] = [[1, 1], [3, 1], [3, 3], [1, 3]];
  const pieces = subtractConvex(outer, inner);
  assert.ok(Math.abs(pieces.reduce((s, p) => s + area(p), 0) - 12) < 1e-9);
});

/** A double-sided pane 3 cm thick on the plane z = 0 (street at +z), 2 m wide, 0.5 to 2.5 m high, with an arched fan above. */
function pane(): { positions: number[]; index: number[] } {
  const positions: number[] = [], index: number[] = [];
  const quad = (a: V3, b: V3, c: V3, d: V3) => { const i = positions.length / 3; positions.push(...a, ...b, ...c, ...d); index.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const tri = (a: V3, b: V3, c: V3) => { const i = positions.length / 3; positions.push(...a, ...b, ...c); index.push(i, i + 1, i + 2); };
  quad([0, 0.5, 0], [2, 0.5, 0], [2, 2.5, 0], [0, 2.5, 0]); // front, facing +z
  quad([0, 0.5, -0.03], [0, 2.5, -0.03], [2, 2.5, -0.03], [2, 0.5, -0.03]); // back, facing -z
  tri([0, 2.5, 0], [2, 2.5, 0], [1, 3.2, 0]); // the fan, front
  tri([0, 2.5, -0.03], [1, 3.2, -0.03], [2, 2.5, -0.03]); // the fan, back
  return { positions, index };
}

test('planBespokeOpenings: the house centre says which way is out, and the opening grows over the fan', () => {
  const p = pane(), ranges: [number, number, number][] = [[0, 0, p.index.length / 3]];
  const facings = new Map([[0, [{ n: [0, 1] as [number, number], d: 0 }, { n: [0, -1] as [number, number], d: 0.03 }]]]);
  for (const [centre, nz] of [[[1, -5], 1], [[1, 5], -1]] as const) {
    const [o] = planBespokeOpenings([{ positions: p.positions, index: p.index, ranges }], () => true, facings, () => centre);
    assert.ok(o, 'one opening');
    assert.ok(Math.abs(o.facade.nz - nz) < 1e-9, `outward normal toward the street side (${nz})`);
    assert.ok(Math.abs(o.y1 - 3.2) < 1e-6, 'the fan joins the opening');
    assert.equal(o.tris.length, 6, 'both faces of the rectangle and the fan');
  }
});

test('dropTriangles: every vertex keeps its owner, so the ground lift samples what it sampled', () => {
  const p = pane(), ranges: [number, number, number][] = [[3, 0, 2], [4, 2, 4]];
  const up = (i: number, sep: ReturnType<typeof separatePands>) => p.positions[sep.source[i] * 3 + 1];
  const before = separatePands(p.index, p.positions.length / 3, ranges);
  const next = dropTriangles(p.index, ranges, new Set([0, 1, 4]));
  const after = separatePands(next.index, p.positions.length / 3, next.ranges);
  assert.deepEqual([...after.owner], [...before.owner]);
  assert.deepEqual([...groundVertices(after.owner, i => up(i, after))], [...groundVertices(before.owner, i => up(i, before))]);
  assert.deepEqual(next.ranges, [[3, 0, 6], [4, 6, 6]]);
  for (const t of [0, 1, 2, 3, 4, 5, 8, 9, 10]) { const q = next.index.slice(t * 3, t * 3 + 3); assert.ok(q[0] === q[1] && q[1] === q[2], `dropped triangle ${t} is degenerate`); }
});

const opening = (): BespokeOpening => ({
  pand: 0, glass: 0, tris: [], facade: { nx: 0, nz: 1 }, t: 0, s0: 0, s1: 2, y0: 0.5, y1: 2.5,
  outline: [[[0, 0.5], [2, 0.5], [2, 2.5]], [[0, 0.5], [2, 2.5], [0, 2.5]]],
});

test('cutWallTriangle: a wall behind the glass loses exactly the opening', () => {
  const o = opening(), src: [V3, V3, V3] = [[-1, 0, -0.05], [5, 0, -0.05], [-1, 6, -0.05]];
  const pieces = cutWallTriangle(src, [o])!;
  assert.ok(pieces?.length);
  const P = (w: V3): P2 => [w[0] * src[0][0] + w[1] * src[1][0] + w[2] * src[2][0], w[0] * src[0][1] + w[1] * src[1][1] + w[2] * src[2][1]];
  const total = pieces.reduce((s, w) => s + area(w.map(P)), 0);
  assert.ok(Math.abs(total - (18 - 4)) < 1e-6, `area ${total}`);
  assert.equal(cutWallTriangle([[3, 3, -0.05], [4, 3, -0.05], [3, 4, -0.05]], [o]), null, 'a triangle clear of the opening stays');
});

test('glassStreaks stay inside the opening; bakedRoomBehind sees a baked room', () => {
  const o = opening();
  for (const t of glassStreaks(o, 'x', '#2a3a42')) for (const q of t.p) {
    assert.ok(q[0] >= o.s0 - 1e-6 && q[0] <= o.s1 + 1e-6 && q[2] >= o.y0 - 1e-6 && q[2] <= o.y1 + 1e-6, 'streak within the outline');
  }
  const floor = facadeTri(o, [0.5, 1, -1], [1.5, 1, -1], [1, 1, -2]);
  assert.equal(bakedRoomBehind(o, [floor]), true);
  assert.equal(bakedRoomBehind(o, [facadeTri(o, [0.5, 1, 1], [1.5, 1, 1], [1, 1, 2])]), false, 'in front of the glass is no room');
});

test('roomParts: a wide opening is furnished in parts that share their inner sides', () => {
  assert.deepEqual(roomParts(0, 3).map(r => r.part), [{ index: 0, openLeft: false, openRight: false }]);
  const parts = roomParts(0, 36);
  assert.equal(parts.length, 9);
  assert.ok(parts.every(r => r.s1 - r.s0 <= BESPOKE_ROOM.segmentM + 1e-9));
  assert.equal(parts[8].s1, 36);
  const left = bespokeRoomLocalTris({ arch: 'boutique', source: 'category' }, 0, 4, 0.5, 3, 'x', parts[0].part);
  assert.ok(!left.some(t => Math.abs(t.n[0]) > 0.9 && t.p.every(p => Math.abs(p[0] - 4) < 1e-3)), 'no shell wall on the shared side');
});

test('a real chunk (Van Baerlestraat, Flaneur): the kept front opens, the house measured as before, nothing without a record', async () => {
  const file = 'public/canal-drive/models/ordinary-buildings/chunks/chunk-face-baerle-14-18.glb';
  const g = await loadGlb(new Uint8Array(fs.readFileSync(file)));
  const manifest = JSON.parse(fs.readFileSync('public/canal-drive/ordinary-buildings-data/chunks.json', 'utf8'));
  const entry = manifest.chunks.find((c: any) => c.name === 'face-baerle-14-18');
  const scene = () => {
    const root = new THREE.Group();
    for (const p of g.primitives) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(p.positions, 3));
      if (p.normals) geo.setAttribute('normal', new THREE.BufferAttribute(p.normals, 3));
      geo.setIndex(new THREE.BufferAttribute(p.indices, 1));
      geo.userData = { ...(p.extras ?? {}) };
      const m = new THREE.MeshStandardMaterial(); m.userData = { ...g.materials[p.material].extras };
      root.add(new THREE.Mesh(geo, m));
    }
    return root;
  };
  const measure = (root: any) => {
    const out: string[] = [];
    root.traverse((o: any) => {
      const geo = o.geometry;
      if (!o.isMesh || !geo?.index || !geo.userData?.pandRanges || geo.userData.liftOnly) return;
      const sep = separatePands(geo.index.array, geo.attributes.position.count, geo.userData.pandRanges), P = geo.attributes.position;
      for (const [pand, list] of groundVertices(sep.owner, i => P.getY(sep.source[i]))) out.push(`${pand}:${list.map(i => sep.source[i]).join(',')}`);
    });
    return out.join('\n');
  };
  const pandId = '0363100012076244';
  const id = entry.pands.find((p: any) => p.pandId === pandId)?.buildingId;
  assert.ok(id, 'Flaneur is in the chunk');
  installBespokeRooms(null);
  const bare = scene(), bareMeasure = measure(bare), bareCount = bare.children.length;
  const none = await dressBespokeRooms(THREE, bare, entry.pands, bespokeRoomLocalTris);
  assert.equal(none.openings, 0); assert.equal(bare.children.length, bareCount); assert.equal(measure(bare), bareMeasure);
  installBespokeRooms({ version: 1, generated: 'test', pands: { [pandId]: { arch: 'boutique', name: 'FLANEUR', source: 'live' } } });
  const root = scene(), before = measure(root);
  const report = await dressBespokeRooms(THREE, root, entry.pands, bespokeRoomLocalTris);
  installBespokeRooms(null);
  assert.equal(report.openings, 2, 'Flaneur has two shop windows');
  assert.ok(report.roomTris > 200 && report.wallTris > 0 && report.glassTris > 12, JSON.stringify(report));
  assert.equal(measure(root), before, 'the per-pand ground lift measures the same vertices');
  const rooms = root.children.filter((m: any) => m.material?.userData?.bespokeRoom);
  assert.ok(rooms.length && rooms.every((m: any) => m.geometry.userData.liftOnly && m.geometry.userData.pandRanges.length), 'rooms are lifted, not measured');
});
