/**
 * Lane blank-walls pass 4, job C review: each painted block-face return seen square-on, before (stock grid) and after
 * (the front's own window extras), from two compiles of one face (scripts/look/return-grid-cmp.ts). The return is
 * found in the "after" GLB as the chunkReturn primitive whose windowGridW matches the report edge; the same camera
 * renders the "before" GLB. Prints the wall's middle in WGS84 (chunk anchor + northOffsetDegrees), its compass facing,
 * length and top, for scripts/look/blank-walls-panos.ts wall mode.
 *   node --import tsx scripts/look/return-grid-close.ts <before dir> <after dir> <face> <pand6> <out dir> [lengthM]
 *     [--dist=<m> --fov=<deg>]   a nearer camera with a wider lens, where the fitted distance stands inside the block
 *     [--camera-from=<dir>]      find the wall (and so the camera) in that compile instead of <after dir>: the same
 *                                cameras for a revised after, including an edge the revision leaves on the stock grid
 */
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { renderModelsNode } from '../../src/canalRecall/glbRaster/render.ts';

const opt = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const [beforeDir, afterDir, face, pand6, out, lenArg] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const fov = Number(opt('fov') ?? 50);
const camDir = opt('camera-from') ?? afterDir;
const report = JSON.parse(fs.readFileSync(path.join(camDir, face, 'report.json'), 'utf8'));
const entry = JSON.parse(fs.readFileSync(path.join(camDir, face, 'manifest-entry.json'), 'utf8'));
const r = report.returns.find((x: any) => x.pandId.endsWith(pand6));
const edges = r.edges.filter((e: any) => e.windows && e.grid);
const edge = lenArg ? edges.find((e: any) => Math.abs(e.lengthM - Number(lenArg)) < 0.05) : edges.sort((a: any, b: any) => b.lengthM - a.lengthM)[0];
const afterGlb = path.join(afterDir, face, 'chunk.glb'), beforeGlb = path.join(beforeDir, face, 'chunk.glb');
const doc = await new NodeIO().registerExtensions([KHRMeshQuantization]).read(path.join(camDir, face, 'chunk.glb'));
const prims = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).filter(p => (p.getMaterial()?.getExtras() as any)?.windowGridW === edge.grid.windowGridW);
if (prims.length !== 1) throw Error(`${face} ${pand6}: ${prims.length} primitives with W ${edge.grid.windowGridW}`);
const pos = prims[0].getAttribute('POSITION')!, idx = prims[0].getIndices();
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], n = [0, 0, 0];
const tri = idx ? idx.getCount() : pos.getCount();
const P = (k: number) => pos.getElement(idx ? idx.getScalar(k) : k, []) as number[];
for (let k = 0; k + 2 < tri; k += 3) {
  const a = P(k), b = P(k + 1), c = P(k + 2);
  for (const q of [a, b, c]) for (let j = 0; j < 3; j++) { min[j] = Math.min(min[j], q[j]); max[j] = Math.max(max[j], q[j]); }
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  n[0] += u[1] * v[2] - u[2] * v[1]; n[1] += u[2] * v[0] - u[0] * v[2]; n[2] += u[0] * v[1] - u[1] * v[0];
}
const nl = Math.hypot(n[0], n[2]), nx = n[0] / nl, nz = n[2] / nl;
const c = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
const width = Math.hypot(max[0] - min[0], max[2] - min[2]), height = max[1] - min[1];
// 800 x 600 at `fov` (default 50 deg) vertical: fit the painted part with a 25 % margin.
const vt = Math.tan(fov / 2 * Math.PI / 180), d = opt('dist') ? Number(opt('dist')) : Math.max(height / 2 / vt, width / 2 / (vt * 4 / 3)) * 1.25 + 2;
const eye = [c[0] + nx * d, c[1], c[2] + nz * d];
const view = { eye, target: c, fov, width: 800, height: 600 };
const dir = path.join(out, `${face}-${pand6}`);
fs.mkdirSync(dir, { recursive: true });
for (const [name, file] of [['before', beforeGlb], ['after', afterGlb]] as const) {
  const [buf] = await renderModelsNode([{ file }], [view], { look: 'recipe', windowGrid: true });
  fs.writeFileSync(path.join(dir, `${name}.png`), buf);
}
// Model frame -> compass (buildingRecipe/instances.ts: E = cos(o)x - sin(o)z, N = -sin(o)x - cos(o)z).
const o = entry.instance.northOffsetDegrees * Math.PI / 180, [lng0, lat0] = entry.instance.anchor;
const E = Math.cos(o) * c[0] - Math.sin(o) * c[2], N = -Math.sin(o) * c[0] - Math.cos(o) * c[2];
const mid = [lng0 + E / (111_320 * Math.cos(lat0 * Math.PI / 180)), lat0 + N / 111_320];
const fE = Math.cos(o) * nx - Math.sin(o) * nz, fN = -Math.sin(o) * nx - Math.cos(o) * nz, faces = (Math.atan2(fE, fN) * 180 / Math.PI + 360) % 360;
console.log(JSON.stringify({ face, pand6, edge: { lengthM: edge.lengthM, facesDeg: edge.facesDeg, grid: edge.grid, bayM: edge.bayM, storeyM: edge.storeyM }, midLngLat: mid.map(v => +v.toFixed(7)), facesDeg: +faces.toFixed(1), widthM: +width.toFixed(2), topM: +max[1].toFixed(2), distM: +d.toFixed(1) }));
