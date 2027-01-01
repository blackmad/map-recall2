import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { SHADOW_ONLY_LAYER } from './shadowStandIns.js';
import { drawAsTiles, disposeTiles, tileGeometry } from './tiledGeometry.js';
import { SharedFrame, precompileShadowsFlag } from './sharedFrame.js';

function mockMap() {
  return {
    getLayer: () => undefined,
    addLayer: () => {},
    moveLayer: () => {},
    getLayersOrder: () => [],
    on: () => {},
    once: () => {},
    getCanvas: () => ({}),
    getZoom: () => 18,
    getCenter: () => ({ lng: 4.884, lat: 52.3745 }),
    getBounds: () => ({ getWest: () => 4.88, getEast: () => 4.89, getSouth: () => 52.37, getNorth: () => 52.38 }),
    triggerRepaint: () => {},
  };
}

test('SharedFrame.compile and compileAsync precompile shadow depth variants with null fog and renderTarget, and skip colour pass for SHADOW_ONLY_LAYER', async () => {
  const calls: Array<{ passTarget: boolean; fogWasNull: boolean; materials: Array<{ type: string; side: number; instancingColor: boolean; batched: boolean }> }> = [];
  let activeTarget: any = null;

  const frame = new SharedFrame(THREE, mockMap());
  frame.scene.fog = new THREE.Fog(0xaabbcc, 100, 500);
  frame.renderer = {
    toneMapping: THREE.NoToneMapping,
    shadowMap: { enabled: true, type: THREE.PCFShadowMap, autoUpdate: false, needsUpdate: false },
    getRenderTarget: () => activeTarget,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    setRenderTarget: (t: any) => { activeTarget = t; },
    resetState: () => {},
    extensions: { get: () => ({}) },
    properties: { get: () => ({ currentProgram: { isReady: () => true } }) },
    compile: (object: any, _camera: any, targetScene: any) => {
      const seen = new Set<any>();
      const materials: Array<{ type: string; side: number; instancingColor: boolean; batched: boolean }> = [];
      object.traverse((m: any) => {
        if (!m.isMesh || !m.material) return;
        const list = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of list) {
          seen.add(mat);
          materials.push({
            type: mat.type,
            side: mat.side,
            instancingColor: !!m.isInstancedMesh && m.instanceColor !== null,
            batched: !!m.isBatchedMesh,
          });
        }
      });
      calls.push({ passTarget: activeTarget !== null, fogWasNull: targetScene.fog === null, materials });
      return seen;
    },
  };

  // Primer on attach: SHADOW_ONLY_LAYER skips colour pass and compiles all 6 depth variants against renderTarget with fog=null.
  (frame as any).rendererReady();
  assert.equal((frame as any).shadowPrimed, true);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].passTarget, false);
  assert.equal(calls[0].materials.length, 0, 'SHADOW_ONLY_LAYER primer skips unused colour programs');
  assert.equal(calls[1].passTarget, true, 'shadow depth compile binds render target so outputColorSpace matches shadowMap');
  assert.equal(calls[1].fogWasNull, true, 'shadow depth compile nulls scene.fog to match WebGLShadowMap _emptyScene');
  assert.equal(calls[1].materials.length, 6, 'all 3 sides x (plain + instanced) depth materials compiled');
  assert.ok(frame.scene.fog !== null, 'scene.fog restored after shadow compile');
  assert.equal(activeTarget, null, 'renderTarget restored to null');

  // BatchedMesh + coloured InstancedMesh through compileAsync: compiles colour pass, then depth pass with instanceColor hidden.
  calls.length = 0;
  const g = new THREE.BoxGeometry(1, 1, 1);
  const batch = new THREE.BatchedMesh(4, 64, 128, new THREE.MeshLambertMaterial({ side: THREE.FrontSide }));
  const gid = batch.addGeometry(g); batch.addInstance(gid);
  batch.castShadow = true; batch.receiveShadow = true;

  const inst = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 1);
  inst.setColorAt(0, new THREE.Color(0xff0000));
  inst.castShadow = true;

  const nonCaster = new THREE.Mesh(g, new THREE.MeshLambertMaterial());
  nonCaster.castShadow = false;

  const group = new THREE.Group();
  group.add(batch, inst, nonCaster);
  await frame.compileAsync(group);

  assert.equal(calls.length, 2);
  assert.equal(calls[0].passTarget, false);
  assert.equal(calls[0].materials.length, 3, 'colour pass compiles all 3 visible meshes');
  assert.equal(calls[1].passTarget, true);
  assert.equal(calls[1].fogWasNull, true);
  assert.equal(calls[1].materials.length, 2, 'depth pass compiles only castShadow=true meshes');
  assert.equal(calls[1].materials[0].batched, true);
  assert.equal(calls[1].materials[0].side, THREE.BackSide, 'FrontSide caster maps to BackSide depth material');
  assert.equal(calls[1].materials[1].instancingColor, false, 'instanceColor hidden during shadow depth compile');
  assert.ok(inst.instanceColor !== null, 'instanceColor restored after shadow depth compile');

  // Tiled owner on TILE_OWNER_LAYER (31): tile children read owner.material via a live getter and must NOT be nulled out!
  calls.length = 0;
  const nx = 10, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nx; j++) for (let i = 0; i <= nx; i++) pos.push(i * 10, j * 10, 0);
  for (let j = 0; j < nx; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  tg.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  const owner = new THREE.Mesh(tg, new THREE.MeshStandardMaterial());
  owner.castShadow = true;
  drawAsTiles(THREE, owner, tileGeometry(THREE, tg, 2, 0)!);
  try {
    frame.compile(owner);
    assert.ok(calls[0].materials.some(m => m.type === 'MeshStandardMaterial'), 'tiled owner material compiled in colour pass');
    assert.ok(calls[1].materials.some(m => m.type === 'MeshDepthMaterial'), 'tiled owner depth material compiled in shadow pass');
  } finally {
    disposeTiles(owner);
  }
});

test('compileAsync waits for every shader of a shared material, not for the one it drew with last', async () => {
  const frame = new SharedFrame(THREE, mockMap()), material = new THREE.MeshStandardMaterial();
  let built = false;
  const drawn = { isReady: () => true }, fresh = { isReady: () => built };
  const renderer = frame.renderer = {
    toneMapping: THREE.NoToneMapping, shadowMap: { enabled: false }, getRenderTarget: () => null, setRenderTarget: () => {}, resetState: () => {},
    extensions: { get: () => ({}) }, compile: () => new Set([material]),
    // The frame drew another mesh of this material since: `currentProgram` is that mesh's shader.
    properties: { get: () => ({ currentProgram: drawn, programs: new Map([['a', drawn], ['b', fresh]]) }) },
  };
  let done = false;
  const wait = frame.compileAsync(new THREE.Mesh(new THREE.PlaneGeometry(), material)).then(() => { done = true; });
  await new Promise(r => setTimeout(r, 40));
  assert.equal(done, false);
  built = true; await wait;
  // A lost context takes the shaders along: nothing to wait for.
  built = false;
  const lost = frame.compileAsync(new THREE.Mesh(new THREE.PlaneGeometry(), material));
  frame.renderer = { ...renderer };
  const t0 = performance.now(); await lost;
  assert.ok(performance.now() - t0 < 500);
});

test('precompileShadowsFlag honours ?precompileShadows=0 kill-switch', () => {
  assert.equal(precompileShadowsFlag(''), true);
  assert.equal(precompileShadowsFlag('?precompileShadows=1'), true);
  assert.equal(precompileShadowsFlag('?precompileShadows=0'), false);
  assert.equal(precompileShadowsFlag('?precompileShadows=false'), false);
});
