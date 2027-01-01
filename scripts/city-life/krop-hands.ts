// "Handen van de schepper" (Hildo Krop, 1940) on the Joep Langebrug, from Kusjekusje's photo scan (CC BY 4.0): stood
// upright, and its brick drum carried on down to the pavement, because the scan stops 0.7 m under the slab.
//
//   npx tsx scripts/city-life/krop-hands.ts <scan.glb> <out.glb>
//   npx tsx scripts/city-life/slim.ts <out.glb> krop_hands --tris 6000 --px 512
//
// Units are the scan's: 1 of them is 0.082 m, from the photographs (slab top 1.39 m over the pavement, top of the
// statue 2.28 m, four panoramas of 2021-2024 within 6 cm).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
import { BufferAttribute, BufferGeometry, DoubleSide, Matrix3, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Raycaster, Vector3 } from 'three';

const [input, out] = process.argv.slice(2);
if (!input || !out) throw new Error('krop-hands.ts <scan.glb> <out.glb>');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(input), root = doc.getRoot(), scene = root.getDefaultScene() ?? root.listScenes()[0];
const node = root.listNodes().find(n => n.getMesh())!, mesh = node.getMesh()!, prim = mesh.listPrimitives()[0];
const pos = prim.getAttribute('POSITION')!.clone(), nor = prim.getAttribute('NORMAL')?.clone(), uv = prim.getAttribute('TEXCOORD_0')!, world = new Matrix4().fromArray(node.getWorldMatrix());
const points = Array.from({ length: pos.getCount() }, (_, i) => new Vector3().fromArray(pos.getElement(i, [])).applyMatrix4(world));

const { data, info } = await sharp(prim.getMaterial()!.getBaseColorTexture()!.getImage()!).resize(2048, 2048).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const colour = (u: number, v: number): number[] => { const at = (t: number, n: number) => Math.min(n - 1, Math.floor((t - Math.floor(t)) * n)), o = (at(v, info.height) * info.width + at(u, info.width)) * info.channels; return [data[o], data[o + 1], data[o + 2]]; };
function surface(): Mesh {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points.flatMap(p => p.toArray())), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(points.flatMap((_, i) => uv.getElement(i, []))), 2)); g.setIndex([...prim.getIndices()!.getArray()!]);
  return new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }));
}
/** What is met from outside, looking level at the upright axis from direction `a`. */
const ray = new Raycaster(), look = (m: Mesh, a: number, y: number): { r: number; c: number[] } | null => {
  ray.set(new Vector3(Math.cos(a) * 20, y, Math.sin(a) * 20), new Vector3(-Math.cos(a), 0, -Math.sin(a))); const h = ray.intersectObject(m)[0];
  return h && { r: 20 - h.distance, c: colour(h.uv!.x, h.uv!.y) };
};

// ---- upright: the joint between the pale slab and the red brick is level all the way round
{
  const m = surface(), joint: Vector3[] = [], red = (c: number[]) => c[0] / (c[2] + 1), STEP = 0.12, MEAN = 4;
  for (let k = 0; k < 36; k++) {
    const a = k / 36 * 2 * Math.PI, column = Array.from({ length: 34 }, (_, j) => look(m, a, 1.6 - j * STEP)), mean = (from: number) => { const q = column.slice(from, from + MEAN).filter(h => h !== null); return q.length < 3 ? NaN : q.reduce((s, h) => s + red(h.c), 0) / q.length; };
    let best = 0.15, at = -1; for (let j = MEAN; j + MEAN <= column.length; j++) { const step = mean(j) - mean(j - MEAN); if (step > best) { best = step; at = j; } }
    if (at >= 0 && column[at]) joint.push(new Vector3(Math.cos(a) * column[at]!.r, 1.6 - at * STEP, Math.sin(a) * column[at]!.r));
  }
  // y = kx·x + kz·z + k by least squares, and once more without what lies far off.
  let use = joint, k = new Vector3();
  for (let round = 0; round < 3; round++) {
    const sum = (f: (p: Vector3) => number) => use.reduce((s, p) => s + f(p), 0);
    k = new Vector3(sum(p => p.x * p.y), sum(p => p.z * p.y), sum(p => p.y)).applyMatrix3(new Matrix3().set(sum(p => p.x * p.x), sum(p => p.x * p.z), sum(p => p.x), sum(p => p.x * p.z), sum(p => p.z * p.z), sum(p => p.z), sum(p => p.x), sum(p => p.z), use.length).invert());
    use = joint.filter(p => Math.abs(k.x * p.x + k.y * p.z + k.z - p.y) < 0.4);
  }
  const up = new Vector3(0, 1, 0), normal = new Vector3(-k.x, 1, -k.y).normalize(), turn = new Quaternion().setFromUnitVectors(normal, up), n = new Vector3(), turnNormal = new Matrix4().makeRotationFromQuaternion(turn).multiply(new Matrix4().extractRotation(world));
  console.log(`joint seen at ${joint.length} of 36 places, ${use.length} used, at ${k.z.toFixed(2)}; the scan leaned ${(normal.angleTo(up) * 180 / Math.PI).toFixed(1)} degrees`);
  points.forEach((p, i) => { pos.setElement(i, p.applyQuaternion(turn).toArray()); nor?.setElement(i, n.fromArray(nor.getElement(i, [])).transformDirection(turnNormal).toArray()); });
}
prim.setAttribute('POSITION', pos).setAttribute('TANGENT', null); if (nor) prim.setAttribute('NORMAL', nor);
node.setMesh(null); scene.addChild(doc.createNode('hands').setMesh(mesh));

// ---- the light of the day it was photographed taken out: the game lights it again
{
  const index = prim.getIndices()!.getArray()!, normals = points.map((_, i) => new Vector3().fromArray(nor!.getElement(i, []))), isBrick = (c: number[]) => c[0] > c[2] * 1.22, PAINT = { stone: 1.5, brick: 1.35 }; // as bright as on the panoramas
  // Light by the way a face looks, l0 + l·n, for stone and for brick apart, a channel each.
  const samples = points.map((at, i) => ({ y: at.y, n: normals[i], c: colour(...uv.getElement(i, []) as [number, number]) })), light = [false, true].map(brick => [0, 1, 2].map(k => {
    const m = new Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), e = m.elements, r = [0, 0, 0, 0];
    for (const { n, c, y } of samples) { if (isBrick(c) !== brick || (brick && y > 0)) continue; const v = [n.x, n.y, n.z, 1]; for (let i = 0; i < 4; i++) { r[i] += v[i] * c[k]; for (let j = 0; j < 4; j++) e[j * 4 + i] += v[i] * v[j]; } }
    if (brick) e[5] += 1e6; // brick only looks sideways: nothing to learn about up and down
    const q = m.invert().elements; return [0, 1, 2, 3].map(i => r.reduce((s, x, j) => s + q[j * 4 + i] * x, 0));
  }));
  console.log('light found', JSON.stringify(light.map(b => b.map(l => l.map(Math.round)))));
  const { width: w, height: h, channels } = info, done = new Uint8Array(w * h), from = Uint8Array.from(data), p = new Vector3();
  for (let t = 0; t < index.length; t += 3) {
    const v = [index[t], index[t + 1], index[t + 2]], q = v.map(i => { const [a, b] = uv.getElement(i, []); return [a * w, b * h]; }), area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); if (Math.abs(area) < 1e-6) continue;
    // Two texels over the edge, for the smaller pictures made from it.
    const x0 = Math.max(0, Math.floor(Math.min(...q.map(a => a[0])) - 2)), x1 = Math.min(w - 1, Math.max(...q.map(a => a[0])) + 2), y0 = Math.max(0, Math.floor(Math.min(...q.map(a => a[1])) - 2)), y1 = Math.min(h - 1, Math.max(...q.map(a => a[1])) + 2), slack = q.map((_, i) => 2 * Math.hypot(q[(i + 1) % 3][0] - q[(i + 2) % 3][0], q[(i + 1) % 3][1] - q[(i + 2) % 3][1]) / Math.abs(area));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const b1 = ((x + 0.5 - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (y + 0.5 - q[0][1])) / area, b2 = ((q[1][0] - q[0][0]) * (y + 0.5 - q[0][1]) - (x + 0.5 - q[0][0]) * (q[1][1] - q[0][1])) / area, b = [1 - b1 - b2, b1, b2];
      const inside = b.every(k => k >= 0) ? 2 : b.every((k, i) => k >= -slack[i]) ? 1 : 0, at = y * w + x; if (inside <= done[at]) continue;
      p.set(0, 0, 0); b.forEach((k, i) => p.addScaledVector(normals[v[i]], k)); p.normalize(); done[at] = inside;
      const c = [0, 1, 2].map(k => from[at * channels + k]), lit = light[Number(isBrick(c))];
      c.forEach((value, k) => { const [a, u, d, l0] = lit[k], here = Math.max(l0 * 0.45, l0 + a * p.x + u * p.y + d * p.z); data[at * channels + k] = Math.min(255, value * l0 / here * (isBrick(c) ? PAINT.brick : PAINT.stone)); });
    }
  }
  prim.getMaterial()!.setExtension('KHR_materials_unlit', null).getBaseColorTexture()!.setMimeType('image/png').setImage(await sharp(data, { raw: { width: w, height: h, channels: channels as 3 } }).png().toBuffer());
}

// ---- the drum: the scan's own strip of brick once round, again and again down to under the pavement
const SIDES = 48, W = 768, H = 32, TOP = -0.8, TALL = 1.15, FOOT = -13, INSIDE = 0.05, solid = surface(), rows = Math.ceil((TOP - FOOT) / TALL), bottom = TOP - rows * TALL, begin = -1.8;
const strip = Buffer.alloc(W * H * 3), sheet = Buffer.alloc(W * H * rows * 3);
const met = Array.from({ length: W }, (_, x) => Array.from({ length: H }, (_, y) => look(solid, x / W * 2 * Math.PI, TOP - (y + 0.5) / H * TALL)));
// Where the scan's ragged edge leaves a hole, the brick of the nearest whole column; light and shade evened out.
const whole = met.map(c => c.every(h => h && h.r > 5.6)), nearest = (x: number) => { for (let d = 0; d < W / 2; d++) for (const i of [(x + d) % W, (x - d + W) % W]) if (whole[i]) return i; return x; };
const columns = met.map((_, x) => met[nearest(x)].map(h => h!.c)), REACH = 24;
for (const k of [0, 1, 2]) {
  const mean = columns.map(c => c.reduce((s, q) => s + q[k], 0) / H), typical = [...mean].sort((p, q) => p - q)[W >> 1];
  columns.forEach((c, x) => { let near = 0; for (let d = -REACH; d <= REACH; d++) near += mean[(x + d + W) % W] / (2 * REACH + 1); c.forEach((q, y) => { strip[(y * W + x) * 3 + k] = Math.min(255, q[k] * typical / near); }); });
}
console.log(`${whole.filter(Boolean).length} of ${W} columns of brick whole`);
// The first course lies as the scan's; each one under it is turned, so that no stain comes back above itself.
for (let r = 0; r < rows; r++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const from = (y * W + (x + r * 331) % W) * 3; strip.copy(sheet, ((r * H + y) * W + x) * 3, from, from + 3); }
const radius = Array.from({ length: SIDES }, (_, k) => (look(solid, k / SIDES * 2 * Math.PI, -1.9)?.r ?? 6.4) - INSIDE), ps: number[] = [], ns: number[] = [], us: number[] = [], ix: number[] = [];
for (let k = 0; k <= SIDES; k++) {
  const a = k / SIDES * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), r = radius[k % SIDES];
  for (const y of [begin, bottom]) { ps.push(c * r, y, s * r); ns.push(c, 0, s); us.push(k / SIDES, (TOP - y) / (rows * TALL)); }
  if (k < SIDES) { const i = k * 2; ix.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); }
}
const image = await sharp(sheet, { raw: { width: W, height: H * rows, channels: 3 } }).png().toBuffer(), buffer = root.listBuffers()[0];
const list = (type: 'VEC2' | 'VEC3' | 'SCALAR', a: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>) => doc.createAccessor().setType(type).setArray(a).setBuffer(buffer);
const brick = doc.createMaterial('drum').setBaseColorTexture(doc.createTexture('drum').setImage(image).setMimeType('image/png'));
const drum = doc.createPrimitive().setMaterial(brick).setIndices(list('SCALAR', new Uint16Array(ix))).setAttribute('POSITION', list('VEC3', new Float32Array(ps))).setAttribute('NORMAL', list('VEC3', new Float32Array(ns))).setAttribute('TEXCOORD_0', list('VEC2', new Float32Array(us)));
scene.addChild(doc.createNode('drum').setMesh(doc.createMesh('drum').addPrimitive(drum)));
await io.write(out, doc);

let rim = 6; while (rim > 3 && Array.from({ length: 12 }, (_, k) => look(solid, k * Math.PI / 6, rim)).filter(h => h && h.r > 5).length < 6) rim -= 0.05;
console.log(`${out}: from ${bottom.toFixed(2)} to ${Math.max(...points.map(p => p.y)).toFixed(2)}, slab top ${rim.toFixed(2)}, drum radius ${Math.min(...radius).toFixed(1)} to ${Math.max(...radius).toFixed(1)}`);
