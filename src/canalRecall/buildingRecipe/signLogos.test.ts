/**
 * Custom sign logos (signLogos.ts + signage.ts + streetChunks/gltf.ts):
 *   - slug normalisation and index lookup;
 *   - logo quad geometry (2 triangles, outward winding, mirrored X keeps outward normal and readable UVs);
 *   - atlas packing builds a valid PNG with non-overlapping UV rects;
 *   - chunk compile embeds ONE sign_logos primitive with an embedded PNG texture for branded signs,
 *     and leaves unbranded signs as stick lettering.
 *   node --import tsx --test src/canalRecall/buildingRecipe/signLogos.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {KHRMaterialsUnlit, KHRMeshQuantization} from '@gltf-transform/extensions';
import * as T from 'three';
import {buildSignLogoAtlas, signLogoFor, signLogoKey, signLogoSlug} from './signLogos.ts';
import {addLettering, logoQuadGeometry} from './signage.ts';
import {compileBuilding} from './compile.ts';
import {compileChunk} from '../streetChunks/compileChunk.ts';
import {validateIntent, type CanalHouseIntent} from './intent.ts';
import type {BuildingFacts} from './facts.ts';

test('signLogoSlug normalises luxury brand names', () => {
  assert.equal(signLogoSlug('CHANEL'), 'chanel');
  assert.equal(signLogoSlug('TIFFANY & CO.'), 'tiffany-and-co');
  assert.equal(signLogoSlug('VAN CLEEF & ARPELS'), 'van-cleef-and-arpels');
  assert.equal(signLogoSlug("TOD'S"), 'tod-s');
  assert.equal(signLogoSlug('HERMÈS'), 'hermes');
});

test('logoQuadGeometry: 2 triangles, outward +z normal for both normal and mirrored frames', () => {
  for (const mirrored of [false, true]) {
    const q = logoQuadGeometry(2, 0.4, mirrored);
    assert.equal(q.triangles, 2);
    assert.equal(q.positions.length, 18);
    assert.equal(q.uvs.length, 12);
    for (let t = 0; t < 2; t++) {
      const i = t * 9;
      const a = new T.Vector3(q.positions[i], q.positions[i + 1], q.positions[i + 2]);
      const b = new T.Vector3(q.positions[i + 3], q.positions[i + 4], q.positions[i + 5]);
      const c = new T.Vector3(q.positions[i + 6], q.positions[i + 7], q.positions[i + 8]);
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      assert.ok(n.z > 0, `mirrored=${mirrored} tri ${t} must face +z`);
    }
  }
});

test('addLettering emits sign/logo quad for indexed brand and sign/lettering for unknown brand', () => {
  const chanel = signLogoFor('CHANEL');
  assert.ok(chanel, 'CHANEL should be in hooft-logos index');

  const g1 = new T.Group();
  const tris1 = addLettering(g1, {leftM: 0, widthM: 5, bottomM: 3.5, heightM: 0.6, depthM: 0.05, frontLeftM: 0, mirrored: false, sign: {text: 'CHANEL', textColour: '#1c1c1a'}}, '#1c1c1a', 'p1');
  assert.equal(tris1, 2);
  assert.equal(g1.children[0].name, 'sign/logo');
  assert.equal(g1.children[0].userData.surface, 'signLogo');

  const g2 = new T.Group();
  const tris2 = addLettering(g2, {leftM: 0, widthM: 5, bottomM: 3.5, heightM: 0.6, depthM: 0.05, frontLeftM: 0, mirrored: false, sign: {text: 'UNKNOWN BOUTIQUE', textColour: '#1c1c1a'}}, '#1c1c1a', 'p2');
  assert.ok(tris2 > 20, 'unknown brand falls back to stick lettering');
  assert.equal(g2.children[0].name, 'sign/lettering');
});

test('buildSignLogoAtlas packs unique logos onto one PNG with valid UV rects', async () => {
  const chanel = signLogoFor('CHANEL')!;
  const dior = signLogoFor('DIOR')!;
  const atlas = await buildSignLogoAtlas([
    {slug: chanel.slug, colour: '#1c1c1a', file: chanel.file},
    {slug: dior.slug, colour: '#f4f2ec', file: dior.file},
    {slug: chanel.slug, colour: '#1c1c1a', file: chanel.file}, // duplicate deduped
  ]);
  assert.equal(atlas.rects.size, 2);
  assert.ok(atlas.png.length > 200);
  for (const [k, [u0, v0, u1, v1]] of atlas.rects) {
    assert.ok(u0 >= 0 && u1 <= 1 && u1 > u0, `${k} u range`);
    assert.ok(v0 >= 0 && v1 <= 1 && v1 > v0, `${k} v range`);
  }
  assert.ok(atlas.rects.has(signLogoKey('chanel', '#1c1c1a')));
});

test('compileChunk embeds sign_logos textured primitive for PC Hooftstraat Dior pand', async () => {
  const face = JSON.parse(fs.readFileSync('scripts/block-face/faces/hooft-80-112/intent.json', 'utf8'));
  const h = face.houses.find((x: {pandId: string}) => x.pandId === '0363100012161527');
  const facts: BuildingFacts = JSON.parse(fs.readFileSync('scripts/block-face/faces/hooft-80-112/pands/0363100012161527/facts.json', 'utf8'));
  const intent = validateIntent({schemaVersion: 1, kind: 'canal-house', id: h.slug, pandId: h.pandId, address: h.address, sources: [{id: 'strip', kind: 'street-panorama', capturedAt: '2024-12-11'}], ...h.design, notes: []} as CanalHouseIntent);
  const built = compileBuilding(intent, facts);
  let hasLogoMesh = false;
  built.group.traverse(o => { if (o instanceof T.Mesh && o.name === 'sign/logo') hasLogoMesh = true; });
  assert.ok(hasLogoMesh, 'Dior pand should emit sign/logo mesh');

  const chunk = await compileChunk([{id: intent.id, intent, facts}], {name: 'test-dior-logo'});
  const io = new NodeIO().registerExtensions([KHRMeshQuantization, KHRMaterialsUnlit]);
  const doc = await io.readBinary(chunk.glb);
  const logoMat = doc.getRoot().listMaterials().find(m => m.getName() === 'sign_logos');
  assert.ok(logoMat, 'GLB should contain sign_logos material');
  assert.equal(logoMat.getAlphaMode(), 'BLEND');
  const tex = logoMat.getBaseColorTexture();
  assert.ok(tex && tex.getImage() && tex.getImage()!.length > 100, 'sign_logos material should carry embedded PNG texture');
});
