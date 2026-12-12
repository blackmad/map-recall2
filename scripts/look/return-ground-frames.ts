/**
 * Lane return-ground (2026-12-12): Node frames of block-face returns at the rider's pose, before | after, for the blind
 * read beside the panorama (scripts/look/street-depth-pano.ts cuts `pano.png` at the same pose and lens). Each chunk GLB
 * is drawn alone (no neighbours, no street) in the recipe look with the shader window grid, from the pose's rider
 * (DEPTH_POSES: eye 1.8 m, heading, 5 deg look-down, 65 deg vertical lens), placed into the chunk's model frame through
 * its manifest instance (anchor, northOffsetDegrees; buildingRecipe/instances.ts).
 *
 *   [PANO_EYE=1] node --import tsx scripts/look/return-ground-frames.ts <before dir> <after dir> <out dir> <pose>=<face>[@<back m>] [...]
 *
 * For a pair judged beside the panorama: PANO_EYE=1 puts the eye where the panorama camera stood (`<out dir>/<pose>/
 * pano.json` panoLngLat, as street-depth-pano.ts cut it) at its 2.44 m (not the rider's 1.8 m), and `@<back m>` steps the eye back along the heading, where the panorama's recorded position sits nearer the
 * wall than its picture does (measure the wall's foot in the panorama: distance = 2.44 / tan(angle below the horizon)).
 *
 * <before|after dir>/<face>/{chunk.glb,manifest-entry.json} as scripts/look/return-grid-cmp.ts writes them; frames go
 * to <out dir>/<pose>/{before,after}.png (1440 x 900).
 */
import fs from 'node:fs';
import path from 'node:path';
import { renderModelsNode } from '../../src/canalRecall/glbRaster/render.ts';
import { DEPTH_POSES } from '../perf/framePoses.ts';
import { PANO_EYE_HEIGHT_M } from '../house-frames/pose.ts';
import { FPS_EYE_HEIGHT_M, FPS_FOV_DEG, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';

const [beforeDir, afterDir, out, ...pairs] = process.argv.slice(2);
if (!pairs.length) { console.error('usage: return-ground-frames.ts <before dir> <after dir> <out dir> <pose>=<face> ...'); process.exit(2); }
for (const pair of pairs) {
  const [poseName, rest] = pair.split('='), [face, backS] = rest.split('@'), back = Number(backS ?? 0);
  const pose = DEPTH_POSES.find(p => p.name === poseName);
  if (!pose) throw Error(`no depth pose ${poseName}`);
  const entry = JSON.parse(fs.readFileSync(path.join(afterDir, face, 'manifest-entry.json'), 'utf8'));
  const [lng0, lat0] = entry.instance.anchor, o = entry.instance.northOffsetDegrees * Math.PI / 180, c = Math.cos(o), s = Math.sin(o);
  // East/north metres -> model x/z: the instance map (E = c x - s z, N = -s x - c z) is its own inverse.
  const toModel = (e: number, n: number) => [c * e - s * n, -s * e - c * n];
  const panoNote = path.join(out, poseName, 'pano.json'), panoEye = process.env.PANO_EYE === '1';
  const at: readonly number[] = panoEye && fs.existsSync(panoNote) ? JSON.parse(fs.readFileSync(panoNote, 'utf8')).panoLngLat : pose.rider;
  const E = (at[0] - lng0) * 111_320 * Math.cos(lat0 * Math.PI / 180), N = (at[1] - lat0) * 111_320;
  const b = pose.bearing * Math.PI / 180, [dx, dz] = toModel(Math.sin(b), Math.cos(b)), [x0, z0] = toModel(E, N), x = x0 - dx * back, z = z0 - dz * back;
  const eyeY = panoEye ? PANO_EYE_HEIGHT_M : FPS_EYE_HEIGHT_M, down = Math.tan(FPS_LOOK_DOWN_DEG * Math.PI / 180) * 10;
  const view = { eye: [x, eyeY, z], target: [x + dx * 10, eyeY - down, z + dz * 10], fov: FPS_FOV_DEG, width: 1440, height: 900 };
  const dir = path.join(out, poseName);
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, root] of [['before', beforeDir], ['after', afterDir]] as const) {
    const [buf] = await renderModelsNode([{ file: path.join(root, face, 'chunk.glb') }], [view], { look: 'recipe', windowGrid: true });
    fs.writeFileSync(path.join(dir, `${name}.png`), buf);
  }
  console.log(poseName, face, JSON.stringify({ eye: view.eye.map(v => +v.toFixed(2)) }));
}
