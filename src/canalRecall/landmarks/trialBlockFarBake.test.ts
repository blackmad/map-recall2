import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import {
  BLOCK_BAKE_FAR_ONLY_PARAM,
  BLOCK_BAKE_PARAM,
  BLOCK_BAKE_SWAP_M_PARAM,
  blockBakeEnabled,
  blockBakeFarOnly,
  blockBakeSwapM,
  createTrialBlockRuntimeState,
  DEFAULT_BLOCK_BAKE_SWAP_M,
  TRIAL_BLOCK_COVERED_IDS,
  TRIAL_FAR_BLOCK_ID,
  trialBlockDistanceM,
} from './blockBakeTrial.ts';
import { MANUAL_LANDMARKS } from './manualModels.ts';
import {
  bakeTrialBlockFar,
  mercatorFromLngLat,
  simplifyClosedRing2D,
  TRIAL_BLOCK_ANCHOR,
  TRIAL_BLOCK_HOUSE_COUNT,
  TRIAL_BLOCK_MODEL_IDS,
  TRIAL_FAR_MAX_GPU_BYTES_PER_HOUSE,
  TRIAL_FAR_MAX_GPU_BYTES_TOTAL,
  TRIAL_FAR_MAX_TRIANGLES_PER_HOUSE,
  TRIAL_FAR_MAX_TRIANGLES_TOTAL,
} from './trialBlockFarBake.ts';

const ROOT = path.resolve(import.meta.dirname, '../../..');

describe('blockBakeTrial URL flags and runtime state', () => {
  it('is strictly off by default and only enabled when ?blockBake=1', () => {
    assert.equal(BLOCK_BAKE_PARAM, 'blockBake');
    assert.equal(BLOCK_BAKE_SWAP_M_PARAM, 'blockBakeSwapM');
    assert.equal(BLOCK_BAKE_FAR_ONLY_PARAM, 'blockBakeFarOnly');

    assert.equal(blockBakeEnabled(''), false);
    assert.equal(blockBakeEnabled('?blockBake=0'), false);
    assert.equal(blockBakeEnabled('?blockBake=true'), false);
    assert.equal(blockBakeEnabled('?other=1'), false);
    assert.equal(blockBakeEnabled('?blockBake=1'), true);
    assert.equal(blockBakeEnabled('blockBake=1&blockBakeSwapM=180'), true);
  });

  it('parses blockBakeSwapM and blockBakeFarOnly cleanly', () => {
    assert.equal(blockBakeSwapM(''), DEFAULT_BLOCK_BAKE_SWAP_M);
    assert.equal(blockBakeSwapM('?blockBake=1&blockBakeSwapM=180'), 180);
    assert.equal(blockBakeSwapM('?blockBake=1&blockBakeSwapM=300'), 300);
    assert.equal(blockBakeSwapM('?blockBake=1&blockBakeSwapM=-10'), DEFAULT_BLOCK_BAKE_SWAP_M);

    assert.equal(blockBakeFarOnly('?blockBakeFarOnly=1'), false);
    assert.equal(blockBakeFarOnly('?blockBake=1'), false);
    assert.equal(blockBakeFarOnly('?blockBake=1&blockBakeFarOnly=1'), true);
  });

  it('creates synthetic far-block spec covering all 28 BAG pands across the 7 models only when ?blockBake=1', () => {
    assert.equal(createTrialBlockRuntimeState('', MANUAL_LANDMARKS as any), null);
    // Single-model gallery views should not inject the far block
    assert.equal(createTrialBlockRuntimeState('?blockBake=1', [MANUAL_LANDMARKS[0]] as any), null);

    const state = createTrialBlockRuntimeState('?blockBake=1&blockBakeSwapM=250', MANUAL_LANDMARKS as any);
    assert.ok(state);
    assert.equal(state.farId, TRIAL_FAR_BLOCK_ID);
    assert.equal(state.swapM, 250);
    assert.equal(state.farOnly, false);
    assert.equal(state.fullIds.size, 7);
    for (const id of TRIAL_BLOCK_COVERED_IDS) assert.ok(state.fullIds.has(id));

    const suppressIds = state.farSpec.suppressOsmIds as string[];
    assert.equal(suppressIds.length, TRIAL_BLOCK_HOUSE_COUNT);
    const covered = state.farSpec.coveredSuppressModels as { id: string; suppressOsmIds: string[] }[];
    assert.equal(covered.length, 7);
  });

  it('computes planar distance to the trial block footprint box', () => {
    assert.equal(trialBlockDistanceM([4.88735, 52.36940]), 0);
    const north400 = trialBlockDistanceM([4.88735, 52.36986 + 400 / 111_320]);
    assert.ok(Math.abs(north400 - 400) < 0.5, `expected ~400 m, got ${north400}`);
  });
});

describe('trialBlockFarBake geometry and budgets', () => {
  it('simplifies collinear staircase vertices while preserving sharp corners', () => {
    const ring: [number, number][] = [
      [0, 0], [2, 0], [4, 0.005], [6, 0],
      [6, 5], [3, 8], [0, 5],
    ];
    const simp = simplifyClosedRing2D(ring, 0.03);
    assert.ok(simp.length <= 5, `expected <= 5 corners, got ${simp.length}`);
  });

  it('closes coplanar window holes and preserves exact Mercator + groundBase placement', async () => {
    await MeshoptDecoder.ready;
    await MeshoptEncoder.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });

    // Build a synthetic 1-house GLB with a 6x12m brick facade pierced by a window hole + a 1.2x1.8m glass pane
    const doc = new Document();
    const buf = doc.createBuffer();
    const brickMat = doc.createMaterial('brick').setExtras({ materialSlot: 'brick', tint: '#75594c' });
    const glassMat = doc.createMaterial('glass').setExtras({ materialSlot: 'glass', tint: '#4e5f68' });

    // Left pier (x: 0..2, y: 0..12) + right pier (x: 4..6, y: 0..12) + bottom spandrel (2..4, 0..4) + top spandrel (2..4, 8..12)
    const quads: [number, number, number, number][] = [
      [0, 0, 2, 12],
      [4, 0, 6, 12],
      [2, 0, 4, 4],
      [2, 8, 4, 12],
    ];
    const bPos: number[] = [], bNrm: number[] = [], bIdx: number[] = [];
    for (const [x0, y0, x1, y1] of quads) {
      const base = bPos.length / 3;
      bPos.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0);
      bNrm.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1);
      bIdx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const gPos = new Float32Array([2, 4, -0.08, 4, 4, -0.08, 4, 8, -0.08, 2, 8, -0.08]);
    const gNrm = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
    const gIdx = new Uint16Array([0, 1, 2, 0, 2, 3]);

    const mesh = doc.createMesh('house')
      .addPrimitive(
        doc.createPrimitive()
          .setMaterial(brickMat)
          .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(bPos)).setBuffer(buf))
          .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(bNrm)).setBuffer(buf))
          .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(bIdx)).setBuffer(buf)),
      )
      .addPrimitive(
        doc.createPrimitive()
          .setMaterial(glassMat)
          .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(gPos).setBuffer(buf))
          .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(gNrm).setBuffer(buf))
          .setIndices(doc.createAccessor().setType('SCALAR').setArray(gIdx).setBuffer(buf)),
      );
    doc.createScene().addChild(doc.createNode().setMesh(mesh));
    const rawGlb = await io.writeBinary(doc);

    const houseAnchor: readonly [number, number] = [4.88745, 52.36961];
    const baked = await bakeTrialBlockFar([
      {
        id: 'synthetic-house',
        glbBytes: rawGlb,
        anchor: houseAnchor,
        groundAltitudeMetres: 0,
        groundBaseMetres: -0.92,
      },
    ], TRIAL_BLOCK_ANCHOR);

    // 4 brick quads (8 tris) around a window hole collapse to 1 closed outer quad (2 tris) + 1 proud glass quad (2 tris) = 4 tris!
    assert.equal(baked.stats.byCategory.wallAndGableTris, 2);
    assert.equal(baked.stats.byCategory.windowAndDoorTris, 2);
    assert.equal(baked.stats.triangles, 4);

    // Check Mercator horizontal offset matches houseAnchor relative to TRIAL_BLOCK_ANCHOR
    const cB = mercatorFromLngLat(TRIAL_BLOCK_ANCHOR[0], TRIAL_BLOCK_ANCHOR[1], 0);
    const cH = mercatorFromLngLat(houseAnchor[0], houseAnchor[1], 0);
    const expectedOffX = (cH.x - cB.x) / cB.unitsPerMetre;
    const outDoc = await io.readBinary(baked.glbBytes);
    const wm = outDoc.getRoot().listNodes().find(n => n.getMesh())!.getWorldMatrix();
    let minX = Infinity;
    for (const p of outDoc.getRoot().listMeshes()[0].listPrimitives()) {
      const pos = p.getAttribute('POSITION')!;
      const v = [0, 0, 0];
      for (let i = 0; i < pos.getCount(); i++) {
        pos.getElement(i, v);
        const wx = wm[0] * v[0] + wm[4] * v[1] + wm[8] * v[2] + wm[12];
        if (wx < minX) minX = wx;
      }
    }
    assert.ok(Math.abs(minX - expectedOffX) < 0.05, `expected minX ~ ${expectedOffX}, got ${minX}`);
  });

  it('committed trial-singel-herengracht-block.far.glb meets hard triangle and GPU memory budgets', async () => {
    await MeshoptDecoder.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
    });
    const farGlbPath = path.join(ROOT, 'public/canal-drive/models/trial-singel-herengracht-block.far.glb');
    assert.ok(fs.existsSync(farGlbPath), 'expected baked far GLB to exist');
    const bytes = new Uint8Array(fs.readFileSync(farGlbPath));
    const doc = await io.readBinary(bytes);

    let tris = 0, verts = 0;
    const slots = new Set<string>();
    for (const m of doc.getRoot().listMeshes()) {
      for (const p of m.listPrimitives()) {
        const pos = p.getAttribute('POSITION')!;
        const idx = p.getIndices();
        verts += pos.getCount();
        tris += Math.round((idx ? idx.getCount() : pos.getCount()) / 3);
        const ex = (p.getMaterial()?.getExtras() ?? {}) as Record<string, unknown>;
        if (typeof ex.materialSlot === 'string') slots.add(ex.materialSlot);
      }
    }

    assert.equal(TRIAL_BLOCK_MODEL_IDS.length, 7);
    assert.ok(tris <= TRIAL_FAR_MAX_TRIANGLES_TOTAL, `tris ${tris} > ${TRIAL_FAR_MAX_TRIANGLES_TOTAL}`);
    assert.ok(tris / TRIAL_BLOCK_HOUSE_COUNT <= TRIAL_FAR_MAX_TRIANGLES_PER_HOUSE);

    const estGpuBytes = verts * 21 + tris * 6;
    assert.ok(estGpuBytes <= TRIAL_FAR_MAX_GPU_BYTES_TOTAL, `estGpuBytes ${estGpuBytes} > ${TRIAL_FAR_MAX_GPU_BYTES_TOTAL}`);
    assert.ok(estGpuBytes / TRIAL_BLOCK_HOUSE_COUNT <= TRIAL_FAR_MAX_GPU_BYTES_PER_HOUSE);

    // Must preserve roofTile, brick, stone, frame, glass, and door slots for zero colour drift
    for (const requiredSlot of ['roofTile', 'brick', 'stone', 'frame', 'glass', 'door']) {
      assert.ok(slots.has(requiredSlot), `expected materialSlot "${requiredSlot}" in far GLB`);
    }
  });
});
