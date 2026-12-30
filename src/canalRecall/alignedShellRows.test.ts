import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alignedShellRowsOn, buildChunk, type MeshBuilding } from './threeBuildingMesh.js';

const ORIGIN = { lng: 4.9, lat: 52.37 };

function makeSlab(id: string, minHeightM: number, heightM: number, style: MeshBuilding['style'] = 'modern'): MeshBuilding {
  const dLng = 24 / (111320 * Math.cos((ORIGIN.lat * Math.PI) / 180));
  const dLat = 12 / 111132;
  const ring: [number, number][] = [
    [ORIGIN.lng, ORIGIN.lat],
    [ORIGIN.lng + dLng, ORIGIN.lat],
    [ORIGIN.lng + dLng, ORIGIN.lat + dLat],
    [ORIGIN.lng, ORIGIN.lat + dLat],
    [ORIGIN.lng, ORIGIN.lat],
  ];
  return {
    id,
    polygons: [[ring]],
    heightM,
    minHeightM,
    style,
    wallHex: '#a58c78',
    groundHex: '#7d6a5c',
    accentHex: '#f0ece4',
    lid: { hex: '#585858', flatLayer: 3 },
    plainLayer: 2,
    layers: { upper: 11, ground: 12, door: 13 },
  };
}

/** Extract front-wall (south edge, y ≈ 0) quads from a built Chunk as `{ z0, z1, u0, u1, v0, v1, layer }` sorted by z0. */
function frontWallQuads(chunk: ReturnType<typeof buildChunk>) {
  const out: Array<{ z0: number; z1: number; u0: number; u1: number; v0: number; v1: number; layer: number }> = [];
  const { positions, uvs, layers, indices } = chunk;
  for (let i = 0; i + 5 < indices.length; i += 6) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2], d = indices[i + 5];
    if (d !== indices[i + 4] && indices[i + 3] !== a) continue;
    // South wall has y ≈ 0 on all 4 corners and spans x from 0 to ~24 m.
    const ys = [positions[a * 3 + 1], positions[b * 3 + 1], positions[c * 3 + 1], positions[d * 3 + 1]];
    if (!ys.every(y => Math.abs(y) < 1e-3)) continue;
    const zs = [positions[a * 3 + 2], positions[b * 3 + 2], positions[c * 3 + 2], positions[d * 3 + 2]];
    const z0 = Math.min(...zs), z1 = Math.max(...zs);
    if (z1 - z0 < 0.05) continue; // lid/underside
    const us = [uvs[a * 2], uvs[b * 2], uvs[c * 2], uvs[d * 2]];
    const vs = [uvs[a * 2 + 1], uvs[b * 2 + 1], uvs[c * 2 + 1], uvs[d * 2 + 1]];
    out.push({
      z0: +z0.toFixed(4),
      z1: +z1.toFixed(4),
      u0: +Math.min(...us).toFixed(4),
      u1: +Math.max(...us).toFixed(4),
      v0: +Math.min(...vs).toFixed(4),
      v1: +Math.max(...vs).toFixed(4),
      layer: layers[a],
    });
  }
  return out.sort((p, q) => p.z0 - q.z0 || p.u0 - q.u0);
}

test('alignedShellRows matches near-detail ground top, upper storey lines, bay widths and non-negative v0 on standard and passage buildings', () => {
  const g = globalThis as { __canalRecallAlignedShellRows?: boolean };
  const prev = g.__canalRecallAlignedShellRows;
  try {
    g.__canalRecallAlignedShellRows = true;
    assert.equal(alignedShellRowsOn(), true);

    // 1. Standard c19 house/block (crown eaves band active!).
    const house = makeSlab('NL.IMBAG.Pand.0363100012160800', 0, 14.6, 'c19');
    const nearHouse = frontWallQuads(buildChunk([house], ORIGIN, 'walls'));
    const shellHouse = frontWallQuads(buildChunk([house], ORIGIN, 'shell'));

    const nearUpper = nearHouse.find(q => q.layer === house.layers!.upper)!;
    const shellGround = shellHouse.find(q => q.z0 === 0)!;
    const shellUpper = shellHouse.find(q => q.z0 === nearUpper.z0)!;
    assert.ok(nearUpper && shellUpper && shellGround);
    assert.equal(shellGround.layer, house.layers!.upper, 'shell keeps upperLayer only (no extra ground/shop tile texture layers)');
    assert.equal(shellGround.z0, 0);
    assert.equal(shellGround.z1, nearUpper.z0, 'shell ground slice ends at exact near groundTop');
    assert.equal(shellUpper.z0, nearUpper.z0, 'shell upper storeys start at exact near groundTop');
    assert.equal(shellUpper.z1, nearUpper.z1, 'shell upper storeys end at exact near facadeTop/eaves');
    assert.equal(shellUpper.v0, nearUpper.v0);
    assert.equal(shellUpper.v1, nearUpper.v1, 'shell upper v-rate matches near storey pitch (no half-storey shift)');
    assert.equal(shellUpper.u0, nearUpper.u0);
    assert.equal(shellUpper.u1, nearUpper.u1, 'shell bay count matches near bayWidthM');
    for (const q of shellHouse) {
      assert.ok(q.v0 >= 0, `non-negative v0 (${q.v0}) avoids windowSdf cellInset artifacts`);
      assert.notEqual(q.layer, house.layers!.ground, 'shell never references groundLayer');
    }

    // 2. Passage-deck slab (like s3-slab on Weesperstraat: passage:NL.IMBAG.Pand.0363100012185595:0).
    const passageSlab = makeSlab('passage:NL.IMBAG.Pand.0363100012185595:0', 3.4, 26.8, 'modern');
    const nearSlab = frontWallQuads(buildChunk([passageSlab], ORIGIN, 'walls'));
    const shellSlab = frontWallQuads(buildChunk([passageSlab], ORIGIN, 'shell'));
    assert.deepEqual(shellSlab, nearSlab, 'passage-deck slab shell wall UVs and storey heights match near detail identically');

    // 3. Kill-switch ?alignedShellRows=0 restores legacy single-quad unrounded shell.
    g.__canalRecallAlignedShellRows = false;
    assert.equal(alignedShellRowsOn(), false);
    const legacyHouse = frontWallQuads(buildChunk([house], ORIGIN, 'shell'));
    assert.equal(legacyHouse.length, 1, 'legacy shell emits one unaligned quad from base to top');
    assert.equal(legacyHouse[0].z0, 0);
    assert.equal(legacyHouse[0].z1, 14.6);
  } finally {
    if (prev === undefined) delete g.__canalRecallAlignedShellRows;
    else g.__canalRecallAlignedShellRows = prev;
  }
});

test('a far wall is one piece wherever the ground floor can be cut or run on in bare wall, with every storey line where the near wall has it', () => {
  const g = globalThis as { __canalRecallAlignedShellRows?: boolean };
  const prev = g.__canalRecallAlignedShellRows;
  g.__canalRecallAlignedShellRows = true;
  try {
    let one = 0, two = 0;
    for (const style of ['canal', 'c19', 'modern'] as const) for (let i = 0; i < 40; i++) {
      const house: MeshBuilding = { ...makeSlab(`NL.IMBAG.Pand.03631000121${60800 + i}`, 0, 9 + i * 0.35, style), openings: { upper: { axes: [0.5], width: 0.4, sill: 0.14, head: 0.85 }, ground: null, door: { axis: 0.5, width: 0.3, bottom: 0, top: 0.9, fanlight: false }, doorWindow: null }, groundHex: undefined };
      const near = frontWallQuads(buildChunk([house], ORIGIN, 'walls')).find(q => q.layer === house.layers!.upper);
      const shell = frontWallQuads(buildChunk([house], ORIGIN, 'shell')).filter(q => q.layer === house.layers!.upper);
      if (!near) continue;
      const nearStorey = (near.z1 - near.z0) / (near.v1 - near.v0);
      const upper = shell[shell.length - 1];
      if (shell.length > 1) { two++; assert.equal(upper.z0, near.z0); assert.equal(upper.v0, near.v0); continue; }
      one++;
      const storey = (upper.z1 - upper.z0) / (upper.v1 - upper.v0);
      assert.ok(Math.abs(storey - nearStorey) < 0.02, `${style} ${house.heightM}: storey ${storey} against ${nearStorey}`);
      const vAtGroundTop = upper.v0 + (near.z0 - upper.z0) / storey;
      assert.ok(Math.abs(vAtGroundTop - Math.round(vAtGroundTop)) < 0.02, `${style} ${house.heightM}: the first floor starts on a storey line (${vAtGroundTop})`);
      assert.ok(upper.v0 >= 0);
    }
    assert.ok(one > 0 && two > 0, `both kinds seen (${one} in one piece, ${two} in two)`);
    console.log(`${one} in one piece, ${two} in two`);
  } finally {
    if (prev === undefined) delete g.__canalRecallAlignedShellRows; else g.__canalRecallAlignedShellRows = prev;
  }
});
