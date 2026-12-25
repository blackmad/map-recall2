/**
 * Seals the installed statue reconstructions that are hollow shells (solidSkin.ts) and thins the closed skin again.
 *
 *   node --import tsx scripts/sculptures/seal-figures.ts [--only=id,id] [--out=dir] [--triangles=6000] [--write]
 *
 * A figure is a shell when its own volume is under 70 % of the sealed one; solid ones are left alone. Without --write the GLBs
 * go to --out (default artifacts/sculptures/sealed) and nothing in scripts/sculptures/installed changes. After --write:
 * build-manual-landmarks.ts --only=<ids>, then build-landmark-lods.ts --only=<ids>.
 */
import fs from 'node:fs';
import path from 'node:path';
import {Document, NodeIO} from '@gltf-transform/core';
import {MeshoptSimplifier} from 'meshoptimizer';
import {Matrix4, Vector3} from 'three';
import {installedRecord} from '../landmarks/installed-figures';
import {meshVolume, sealFigure, type Mesh} from '../../src/canalRecall/sculptures/solidSkin';

const arg = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const write = process.argv.includes('--write'), out = arg('out') ?? 'artifacts/sculptures/sealed', budget = Number(arg('triangles') ?? 6000);
/** Metres. A wider opening is the pose itself: an arm off the body, the space under a desk. */
const WIDEST_GAP = 0.25;
const dir = 'scripts/sculptures/installed';
const ids = arg('only')?.split(',') ?? fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));

async function readMesh(file: string): Promise<Mesh> {
  const positions: number[] = [], indices: number[] = [], v = new Vector3();
  for (const node of (await new NodeIO().read(file)).getRoot().listNodes()) for (const p of node.getMesh()?.listPrimitives() ?? []) {
    const a = p.getAttribute('POSITION')!, first = positions.length / 3, m = new Matrix4().fromArray(node.getWorldMatrix()), index = p.getIndices();
    for (let i = 0; i < a.getCount(); i++) { v.fromArray(a.getElement(i, [])).applyMatrix4(m); positions.push(v.x, v.y, v.z); }
    for (let i = 0; i < (index?.getCount() ?? a.getCount()); i++) indices.push(first + (index ? index.getScalar(i) : i));
  }
  return {positions: Float32Array.from(positions), indices: Uint32Array.from(indices)};
}

function thinned(mesh: Mesh, triangles: number): Mesh {
  const [indices] = MeshoptSimplifier.simplify(mesh.indices, mesh.positions, 3, triangles * 3, 0.02), used = new Map<number, number>(), positions: number[] = [];
  for (let i = 0; i < indices.length; i++) {
    const v = indices[i];
    if (!used.has(v)) { used.set(v, used.size); positions.push(...mesh.positions.subarray(v * 3, v * 3 + 3)); }
    indices[i] = used.get(v)!;
  }
  return {positions: Float32Array.from(positions), indices};
}

await MeshoptSimplifier.ready;
for (const id of ids) for (const figure of installedRecord(id)?.figures ?? []) {
  if (figure.wallCut || !figure.route?.startsWith('TRELLIS') || figure.route.includes('sealed')) continue; // reliefs are open at the back
  const mesh = await readMesh(figure.glb), ys = mesh.positions.filter((_, i) => i % 3 === 1);
  const height = ys.reduce((a, b) => Math.max(a, b), -Infinity) - ys.reduce((a, b) => Math.min(a, b), Infinity), cell = height / 130;
  const skin = sealFigure(mesh, cell, [1.3, 2.6, 4, 6, 8, 10.5, 13].map(k => k * cell).filter(r => r <= WIDEST_GAP / 2)), own = Math.abs(meshVolume(mesh));
  const report = `${id}/${figure.name}: ${(own * 1000).toFixed(0)} l as a shell, ${(skin.volume * 1000).toFixed(0)} l sealed (gaps up to ${(skin.close * 200).toFixed(0)} cm)`;
  if (own > skin.volume * 0.7) { console.log(`${report}: already solid, left alone`); continue; }
  const thin = thinned(skin, budget), doc = new Document(), buffer = doc.createBuffer();
  const prim = doc.createPrimitive().setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(thin.positions).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(thin.indices).setBuffer(buffer));
  doc.createScene().addChild(doc.createNode(figure.name).setMesh(doc.createMesh(figure.name).addPrimitive(prim)));
  const file = write ? figure.glb : path.join(out, id, `${figure.name}.glb`);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  await new NodeIO().write(file, doc);
  if (write) {
    const record = installedRecord(id)!;
    record.figures.find(f => f.name === figure.name)!.route = `${figure.route}; sealed to one closed skin (seal-figures.ts)`;
    fs.writeFileSync(`${dir}/${id}.json`, `${JSON.stringify(record, null, 1)}\n`);
  }
  console.log(`${report}; ${mesh.indices.length / 3} to ${thin.indices.length / 3} triangles`);
}
