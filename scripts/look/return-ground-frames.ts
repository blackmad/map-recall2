/**
 * Lane return-ground (2026-12-12): Node frames of block-face returns at the rider's pose, before | after, for the blind
 * read beside the panorama (scripts/look/street-depth-pano.ts cuts `pano.png` at the same pose and lens). Each chunk GLB
 * is drawn alone (no neighbours, no street) in the recipe look with the shader window grid, from the pose's rider
 * (DEPTH_POSES: eye 1.8 m, heading, 5 deg look-down, 65 deg vertical lens), placed into the chunk's model frame through
 * its manifest instance (anchor, northOffsetDegrees; buildingRecipe/instances.ts).
 *
 *   node --import tsx scripts/look/return-ground-frames.ts <before dir> <after dir> <out dir> <pose>=<face> [...]
 *
 * <before|after dir>/<face>/{chunk.glb,manifest-entry.json} as scripts/look/return-grid-cmp.ts writes them; frames go
 * to <out dir>/<pose>/{before,after}.png (1440 x 900).
 */
import fs from 'node:fs';
import path from 'node:path';
import { renderModelsNode } from '../../src/canalRecall/glbRaster/render.ts';
import { DEPTH_POSES } from '../perf/framePoses.ts';
import { FPS_EYE_HEIGHT_M, FPS_FOV_DEG, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';

const [beforeDir, afterDir, out, ...pairs] = process.argv.slice(2);
if (!pairs.length) { console.error('usage: return-ground-frames.ts <before dir> <after dir> <out dir> <pose>=<face> ...'); process.exit(2); }
for (const pair of pairs) {
  const [poseName, face] = pair.split('=');
  const pose = DEPTH_POSES.find(p => p.name === poseName);
  if (!pose) throw Error(`no depth pose ${poseName}`);
  const entry = JSON.parse(fs.readFileSync(path.join(afterDir, face, 'manifest-entry.json'), 'utf8'));
  const [lng0, lat0] = entry.instance.anchor, o = entry.instance.northOffsetDegrees * Math.PI / 180, c = Math.cos(o), s = Math.sin(o);
  // East/north metres -> model x/z: the instance map (E = c x - s z, N = -s x - c z) is its own inverse.
  const toModel = (e: number, n: number) => [c * e - s * n, -s * e - c * n];
  const E = (pose.rider[0] - lng0) * 111_320 * Math.cos(lat0 * Math.PI / 180), N = (pose.rider[1] - lat0) * 111_320;
  const [x, z] = toModel(E, N), b = pose.bearing * Math.PI / 180, [dx, dz] = toModel(Math.sin(b), Math.cos(b));
  const down = Math.tan(FPS_LOOK_DOWN_DEG * Math.PI / 180) * 10;
  const view = { eye: [x, FPS_EYE_HEIGHT_M, z], target: [x + dx * 10, FPS_EYE_HEIGHT_M - down, z + dz * 10], fov: FPS_FOV_DEG, width: 1440, height: 900 };
  const dir = path.join(out, poseName);
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, root] of [['before', beforeDir], ['after', afterDir]] as const) {
    const [buf] = await renderModelsNode([{ file: path.join(root, face, 'chunk.glb') }], [view], { look: 'recipe', windowGrid: true });
    fs.writeFileSync(path.join(dir, `${name}.png`), buf);
  }
  console.log(poseName, face, JSON.stringify({ eye: view.eye.map(v => +v.toFixed(2)) }));
}
