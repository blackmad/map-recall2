/**
 * Node first-person frames of the walls chunk at a depth pose (lane party-seams, 2026-12-12): the pands within --radius
 * of the rider built as ONE walls chunk on the game's path (buildFeatureChunk, photo look, streets, profiles, context),
 * drawn flat in their wall tint and baked shade (no textures, no extras, no landmarks) against a sky colour, through
 * the game's first-person lens (eye 1.8 m, 65 deg vertical, 5 deg look-down). A slit the mesh leaves open shows as sky
 * or as the block's far side. For before/after pairs of mesh changes, not for looks.
 *
 *   node --import tsx scripts/look/seam-pose-frames.ts <out dir> <pose,pose,...> [--radius 70] [--width 1440 --height 900]
 * Writes <out>/<pose>/frame.png.
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets, shellProfiles } from '../world/shellBake.ts';
import type { Feature } from '../world/pipeline.ts';
import { buildFeatureChunk, asPolygons, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import { rasteriseScene, type RasterScene } from '../../src/canalRecall/glbRaster/raster.ts';
import { pngOf } from '../../src/canalRecall/glbRaster/render.ts';
import { DEPTH_POSES } from '../perf/framePoses.ts';
import { FPS_EYE_HEIGHT_M, FPS_FOV_DEG, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const argv = process.argv.slice(2), opt = (k: string, d: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const [out, names] = argv;
if (!out || !names) { console.error('usage: seam-pose-frames.ts <out dir> <pose,pose,...> [--radius 70]'); process.exit(2); }
const radius = Number(opt('--radius', '70')), width = Number(opt('--width', '1440')), height = Number(opt('--height', '900'));
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const tileOf = (lng: number, lat: number) => { const n = 2 ** 14, r = lat * Math.PI / 180; return `${Math.floor(((lng + 180) / 360) * n)}/${Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)}`; };
const boxOf = (f: Feature) => { const b = [Infinity, Infinity, -Infinity, -Infinity] as [number, number, number, number]; for (const [x, y] of asPolygons(f.geometry).flat(2)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
const lin = (c: number) => { const x = c / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };

const session = new PreviewSession('photo');
for (const name of names.split(',')) {
  const pose = DEPTH_POSES.find(p => p.name === name);
  if (!pose) throw new Error(`no depth pose ${name}`);
  const [lng, lat] = pose.rider, ex = (lng - ORIGIN.lng) * KX, ey = (lat - ORIGIN.lat) * KY;
  const tiles = new Set<string>();
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) tiles.add(tileOf(lng + dx * radius / KX, lat + dy * radius / KY));
  const all: Feature[] = [];
  for (const t of tiles) all.push(...(await session.rows(t)).map(r => r.styled as Feature).filter(f => f?.geometry));
  const near = all.filter(f => { const [x0, y0, x1, y1] = boxOf(f); const cx = Math.max(x0, Math.min(lng, x1)), cy = Math.max(y0, Math.min(lat, y1)); return Math.hypot((cx - lng) * KX, (cy - lat) * KY) < radius; });
  const ids = new Set(near.map(f => f.properties.id));
  const context = new BuildingContextIndex(all, boxOf).neighbors(near, g => ids.has(g.properties.id));
  const ch = buildFeatureChunk(near as never, 'photo', 'walls', shellStreets(REPO_ROOT, near as never), shellProfiles(REPO_ROOT), context as never);
  // Chunk metres (x east, y north, z up) to the raster's three.js frame (x east, y up, z south), eye at the rider.
  const n = ch.positions.length / 3, g = 4;
  const positions = new Float32Array((n + g) * 3), colors = new Float32Array((n + g) * 3);
  for (let v = 0; v < n; v++) {
    positions[v * 3] = ch.positions[v * 3] - ex; positions[v * 3 + 1] = ch.positions[v * 3 + 2]; positions[v * 3 + 2] = -(ch.positions[v * 3 + 1] - ey);
    const s = ch.tints[v * 4 + 3] / 255 || 1;
    for (let k = 0; k < 3; k++) colors[v * 3 + k] = lin(ch.tints[v * 4 + k]) * s;
  }
  // A grey ground square under everything.
  const G = radius * 2;
  [[-G, -G], [G, -G], [G, G], [-G, G]].forEach(([x, z], i) => { positions.set([x, -0.05, z], (n + i) * 3); colors.set([0.18, 0.18, 0.17], (n + i) * 3); });
  const indices = new Uint32Array(ch.indices.length + 6); indices.set(ch.indices); indices.set([n, n + 2, n + 1, n, n + 3, n + 2], ch.indices.length);
  const scene: RasterScene = { positions, normals: new Float32Array((n + g) * 3), uvs: new Float32Array((n + g) * 2), shade: new Float32Array(n + g).fill(1), colors, indices, triMaterial: new Uint16Array(indices.length / 3).fill(1, ch.indices.length / 3), materials: [{ kind: 'unlit', color: [1, 1, 1], doubleSided: false }, { kind: 'unlit', color: [1, 1, 1], doubleSided: true }] };
  const b = pose.bearing * Math.PI / 180, down = FPS_LOOK_DOWN_DEG * Math.PI / 180;
  const eye = [0, FPS_EYE_HEIGHT_M, 0], target = [Math.sin(b) * Math.cos(down) * 10, FPS_EYE_HEIGHT_M - Math.sin(down) * 10, -Math.cos(b) * Math.cos(down) * 10];
  const img = rasteriseScene(scene, { eye, target, fov: FPS_FOV_DEG, width, height, near: 0.1, far: 2000 }, { background: [0.45, 0.62, 0.85], light: null });
  fs.mkdirSync(path.join(out, name), { recursive: true });
  fs.writeFileSync(path.join(out, name, 'frame.png'), await pngOf(img));
  console.log(`${name}: ${near.length} pands, ${ch.indices.length / 3} triangles -> ${path.join(out, name, 'frame.png')}`);
}
