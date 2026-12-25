/**
 * Loaves from a free photo scan, made fit for the room kit: "Baked goods" by Rigsters (CC BY 4.0,
 * https://sketchfab.com/3d-models/baked-goods-d1ae09e3cb8343bc8790b15928452906; credited on credits.html).
 *
 *   node --import tsx scripts/room-kit/scan-bread.ts <baked_goods.glb>
 *
 * The kit draws a whole shop without a texture per thing, so each loaf's photo goes onto its corners as colour, its
 * corners are thinned to three levels, and it is laid with its foot at z = 0 and its long side along y, in metres.
 * Writes src/canalRecall/roomKit/breadScans.json.
 */
import { writeFileSync } from 'node:fs';
import { NodeIO, type mat4 } from '@gltf-transform/core';
import { ALL_EXTENSIONS, type PBRSpecularGlossiness } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

/** Length of each on the shelf (metres) and triangles by level. */
const LOAF = [380, 150, 44], SMALL = [170, 70, 20];
const WANT: Record<string, { id: string; long: number; tris: number[] }> = {
  'bread-1': { id: 'poppy', long: 0.27, tris: LOAF }, 'bread-2': { id: 'sesame', long: 0.27, tris: LOAF }, 'bread-3': { id: 'oat', long: 0.28, tris: LOAF }, 'bread-4': { id: 'farmer', long: 0.29, tris: LOAF },
  'bread-roll-1': { id: 'seedRoll', long: 0.105, tris: SMALL }, 'bread-roll-2': { id: 'whiteRoll', long: 0.1, tris: SMALL }, 'bread-roll-3': { id: 'bun', long: 0.1, tris: SMALL }, 'bread-roll-4': { id: 'cheeseRoll', long: 0.1, tris: SMALL },
  'pastry-1': { id: 'croissant', long: 0.14, tris: SMALL }, 'pastry-3': { id: 'chocolate', long: 0.14, tris: SMALL },
};
type V3 = [number, number, number];
const apply = (m: mat4, v: number[]): V3 => [0, 1, 2].map(k => m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k]) as V3;

await MeshoptSimplifier.ready;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2]);
const out: Record<string, { pos: number[]; rgb: number[]; idx: number[] }[]> = {};
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh(), name = mesh?.getName().split('_')[0] ?? '', want = WANT[name]; if (!mesh || !want) continue;
  const prim = mesh.listPrimitives()[0], P = prim.getAttribute('POSITION')!, T = prim.getAttribute('TEXCOORD_0')!, I = prim.getIndices()!, world = node.getWorldMatrix();
  const material = prim.getMaterial()!, spec = material.getExtension<PBRSpecularGlossiness>('KHR_materials_pbrSpecularGlossiness'), image = (spec?.getDiffuseTexture() ?? material.getBaseColorTexture())!.getImage()!;
  const { data, info } = await sharp(Buffer.from(image)).resize(256, 256).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // One corner per place: the picture's seams go, their colours are averaged.
  const at = new Map<string, number>(), weld: number[] = [], pts: V3[] = [];
  for (let i = 0; i < P.getCount(); i++) { const p = apply(world, P.getElement(i, [])), q: V3 = [p[0], -p[2], p[1]], key = q.map(v => v.toFixed(3)).join(); let j = at.get(key); if (j === undefined) { at.set(key, j = pts.length); pts.push(q); } weld.push(j); }
  const sum = pts.map(() => [0, 0, 0, 0]), idx: number[] = [];
  for (let t = 0; t < I.getCount(); t += 3) {
    const v = [0, 1, 2].map(k => I.getScalar(t + k)), w = v.map(k => weld[k]), uv = v.map(k => T.getElement(k, [])); if (new Set(w).size < 3) continue; idx.push(...w);
    // The picture over each corner's third of the triangle.
    for (let k = 0; k < 3; k++) for (const [a, b, c] of [[1, 0, 0], [0.8, 0.1, 0.1], [0.65, 0.3, 0.05], [0.65, 0.05, 0.3]]) {
      const s = [0, 1].map(q => uv[k][q] * a + uv[(k + 1) % 3][q] * b + uv[(k + 2) % 3][q] * c), x = Math.min(info.width - 1, Math.floor((s[0] - Math.floor(s[0])) * info.width)), y = Math.min(info.height - 1, Math.floor((s[1] - Math.floor(s[1])) * info.height)), o = (y * info.width + x) * 3, e = sum[w[k]];
      for (let q = 0; q < 3; q++) e[q] += data[o + q] / 255; e[3]++;
    }
  }
  // Long side along y, foot on the shelf, the wanted length.
  const mid = [0, 1].map(k => pts.reduce((s, p) => s + p[k], 0) / pts.length); let xx = 0, xy = 0, yy = 0; for (const p of pts) { const a = p[0] - mid[0], b = p[1] - mid[1]; xx += a * a; xy += a * b; yy += b * b; }
  const turn = Math.PI / 2 - Math.atan2(2 * xy, xx - yy) / 2, c = Math.cos(turn), s = Math.sin(turn);
  let q = pts.map(p => { const a = p[0] - mid[0], b = p[1] - mid[1]; return [a * c - b * s, a * s + b * c, p[2]] as V3; });
  const lo = [0, 1, 2].map(k => Math.min(...q.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...q.map(p => p[k]))), k = want.long / (hi[1] - lo[1]);
  q = q.map(p => [(p[0] - (lo[0] + hi[0]) / 2) * k, (p[1] - (lo[1] + hi[1]) / 2) * k, (p[2] - lo[2]) * k]);
  const pos = new Float32Array(q.flat()), rgb = new Float32Array(sum.flatMap(e => [e[0] / e[3], e[1] / e[3], e[2] / e[3]]));
  out[want.id] = want.tris.map(tris => {
    const [kept] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(idx), pos, 3, rgb, 3, [0.35, 0.35, 0.35], null, tris * 3, 1, []), used = new Map<number, number>(), o = { pos: [] as number[], rgb: [] as number[], idx: [] as number[] };
    for (const v of kept) { let n = used.get(v); if (n === undefined) { used.set(v, n = used.size); for (let e = 0; e < 3; e++) { o.pos.push(Math.round(pos[v * 3 + e] * 1e4)); o.rgb.push(Math.round(rgb[v * 3 + e] * 255)); } } o.idx.push(n); }
    return o;
  });
  console.log(want.id.padEnd(12), 'size', [0, 1, 2].map(e => ((hi[e] - lo[e]) * k).toFixed(2)).join(' x '), 'triangles', out[want.id].map(l => l.idx.length / 3).join(' '));
}
writeFileSync('src/canalRecall/roomKit/breadScans.json', `${JSON.stringify(out)}\n`);
