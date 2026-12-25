import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {Document, NodeIO} from '@gltf-transform/core';
import {EXTMeshoptCompression, KHRMeshQuantization} from '@gltf-transform/extensions';
import {quantize} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer';
import {faults, FLICKER_LIMIT_M2} from './check-model-flicker';
import {loadMaterialSoup} from './material-soup';
import {flicker, HOLE_PX, proven, resolveExport, resolveFile, resolveInstall} from './resolve-file';
import {findHoles} from './resolve-proof';
import {describe} from './resolve-records';

type Box = [string, number[], number[]];
const FACES = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]], NORMALS = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]];

/** A model file of boxes, one primitive per material, stored the way the exports store them (16-bit corners, meshopt). */
async function glbOf(...boxes: Box[]): Promise<Uint8Array> {
  await MeshoptEncoder.ready; await MeshoptDecoder.ready;
  const doc = new Document(), buffer = doc.createBuffer(), mesh = doc.createMesh('m');
  doc.createScene().addChild(doc.createNode('m').setMesh(mesh));
  for (const name of new Set(boxes.map(b => b[0]))) {
    const pos: number[] = [], nor: number[] = [], idx: number[] = [];
    for (const [, lo, hi] of boxes.filter(b => b[0] === name)) FACES.forEach((face, f) => {
      const at = pos.length / 3;
      // Corner number: bit 2 = x, bit 1 = y, bit 0 = z.
      for (const c of face) { pos.push(c & 4 ? hi[0] : lo[0], c & 2 ? hi[1] : lo[1], c & 1 ? hi[2] : lo[2]); nor.push(...NORMALS[f]); }
      const [a, b, c] = [0, 1, 2].map(k => pos.slice((at + k) * 3, (at + k) * 3 + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
      const out = NORMALS[f][0] * (u[1] * w[2] - u[2] * w[1]) + NORMALS[f][1] * (u[2] * w[0] - u[0] * w[2]) + NORMALS[f][2] * (u[0] * w[1] - u[1] * w[0]) > 0;
      idx.push(...(out ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(i => i + at));
    });
    mesh.addPrimitive(doc.createPrimitive().setMaterial(doc.createMaterial(name)).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(idx)).setBuffer(buffer))
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buffer)).setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(nor)).setBuffer(buffer)));
  }
  await doc.transform(quantize({quantizePosition: 16}));
  doc.createExtension(EXTMeshoptCompression).setRequired(true);
  return new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder}).writeBinary(doc);
}
const HOUSE: Box = ['brick', [0, 0, 0], [10, 8, 6]];
/** A stone band sunk into the wall with its face on the wall's plane, and a lintel block that ends level with it. */
const BAND: Box = ['stone', [2, 3, 5], [8, 4, 6]];
const temp = (name: string) => path.join(os.tmpdir(), `resolve-test-${process.pid}-${name}.glb`);

test('a band on the wall plane stops flickering, no hole opens, and the file stays a model', async () => {
  const from = temp('in'), to = temp('out');
  try {
    fs.writeFileSync(from, await glbOf(HOUSE, BAND));
    const r = await resolveFile('band', from, to);
    assert.ok(r.before > 5.5 && r.before < 6.1, `${r.before} m2 before`);
    assert.equal(r.after, 0);
    assert.ok(proven(r) && r.holes.pixels === 0, JSON.stringify(r.holes));
    const soup = await loadMaterialSoup(to);
    assert.deepEqual(soup.materials.map(m => m.name).sort(), ['brick', 'stone']);
    assert.equal(soup.indices.length / 3, r.trianglesAfter);
  } finally { fs.rmSync(from, {force: true}); fs.rmSync(to, {force: true}); }
});

test('an export without flicker is left byte for byte as it is', async () => {
  const file = temp('clean'), bytes = await glbOf(HOUSE);
  try {
    fs.writeFileSync(file, bytes);
    assert.equal(await resolveExport('clean', file), null);
    assert.deepEqual(new Uint8Array(fs.readFileSync(file)), bytes);
  } finally { fs.rmSync(file, {force: true}); }
});

test('an installed entry describes the resolved bytes', async () => {
  const {bytes, entry} = await resolveInstall('house', await glbOf(HOUSE, BAND), 24), file = temp('installed');
  try {
    fs.writeFileSync(file, bytes);
    const soup = await loadMaterialSoup(file);
    assert.equal(entry.bytes, bytes.length);
    assert.equal(entry.triangles, soup.indices.length / 3);
    assert.equal(flicker(soup), 0);
  } finally { fs.rmSync(file, {force: true}); }
});

test('the hole test sees a missing piece of wall', async () => {
  const file = temp('hole');
  try {
    fs.writeFileSync(file, await glbOf(HOUSE));
    const soup = await loadMaterialSoup(file), torn = {...soup, indices: soup.indices.slice(3)};
    assert.equal(findHoles(soup, soup).pixels, 0);
    assert.ok(findHoles(soup, torn).worstArea > 5);
  } finally { fs.rmSync(file, {force: true}); }
});

test('on a large building the hole test tells a bar that moved 3 cm from one that is gone', async () => {
  const file = temp('bars'), bars = (z: number, n = 30): Box[] => Array.from({length: n}, (_, i): Box => ['bronze', [4 + i * 5, 4, 10.1], [4.08 + i * 5, 54, z]]), tower: Box = ['stone', [0, 0, 0], [160, 60, 10]];
  const soupOf = async (...boxes: Box[]) => { fs.writeFileSync(file, await glbOf(...boxes)); return loadMaterialSoup(file); };
  try {
    const whole = await soupOf(tower, ...bars(10.2)), moved = findHoles(whole, await soupOf(tower, ...bars(10.23))), gone = findHoles(whole, await soupOf(tower, ...bars(10.2, 20)));
    assert.ok(moved.worstArea <= 0.1, `${moved.worstArea} m2 for bars that only moved`);
    assert.ok(gone.worstArea > 5, `${gone.worstArea} m2 for ten missing bars`);
  } finally { fs.rmSync(file, {force: true}); }
});

test('the check lists only models over the limit', () => {
  assert.deepEqual(faults({b: 2.04, a: 0.61, clean: 0, small: FLICKER_LIMIT_M2}), {a: 0.6, b: 2});
});

test('a rewritten file gets a new size, count and hashes in its row, and no field it did not have', () => {
  const row = {id: 'x', modelUrl: './x.glb', triangles: 12, bytes: 9, name: 'X'}, next = describe(row, new Uint8Array([1, 2]), 40);
  assert.deepEqual(next, {...row, triangles: 40, bytes: 2});
  assert.match(describe({...row, hash: 'old'}, new Uint8Array([1, 2]), 40).hash, /^[0-9a-f]{64}$/);
});

test('a letter painted 5 mm in front of its board and lost in it fails the proof; one moved out passes', async () => {
  const from = temp('sign'), lost = temp('sign-lost'), clear = temp('sign-clear');
  const board: Box = ['dark', [2, 3, 5.9], [8, 5, 6.1]], letter = (z: number): Box => ['gold', [3, 3.4, 6], [3.6, 4.6, z]];
  try {
    fs.writeFileSync(from, await glbOf(HOUSE, board, letter(6.105)));
    fs.writeFileSync(lost, await glbOf(HOUSE, board, letter(6.09)));
    fs.writeFileSync(clear, await glbOf(HOUSE, board, letter(6.135)));
    const whole = await loadMaterialSoup(from), bad = findHoles(whole, await loadMaterialSoup(lost)), good = findHoles(whole, await loadMaterialSoup(clear));
    assert.ok(bad.worstPixels <= HOLE_PX, 'the hole test alone lets it pass');
    assert.ok(Math.abs(bad.paintedOver - 0.72) < 0.1, `${bad.paintedOver} m2 painted over`);
    assert.equal(good.paintedPixels, 0);
    assert.ok(!proven({after: 0, holes: bad, openingsWorse: [], overLimit: []}));
  } finally { for (const f of [from, lost, clear]) fs.rmSync(f, {force: true}); }
});

test('panes moved clear of a wall are not cut out of it as well', async () => {
  // Forty panes flush with the wall. Moved out they need no new triangles; cut out of the wall they would need some 240.
  const panes: Box[] = Array.from({length: 40}, (_, i): Box => ['glass', [0.3 + (i % 10) * 0.97, 0.5 + Math.floor(i / 10) * 1.9, 5.9], [0.9 + (i % 10) * 0.97, 1.7 + Math.floor(i / 10) * 1.9, 6]]);
  const from = temp('panes'), to = temp('panes-out');
  try {
    fs.writeFileSync(from, await glbOf(HOUSE, ['stone', [4, -0.5, 6.2], [6, 0, 7]], ...panes));
    const r = await resolveFile('panes', from, to);
    assert.ok(r.before > 20 && r.after === 0, `${r.before} -> ${r.after} m2`);
    assert.equal(r.moved, 40);
    assert.equal(r.trianglesAfter, r.trianglesBefore);
  } finally { fs.rmSync(from, {force: true}); fs.rmSync(to, {force: true}); }
});
