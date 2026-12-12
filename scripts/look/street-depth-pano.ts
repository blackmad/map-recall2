/**
 * Street-depth reference photos (lane depth-poses, 2026-12-11): for each pinned pose (scripts/perf/framePoses.ts
 * DEPTH_POSES) the Amsterdam city panorama (data.amsterdam.nl, open data) nearest the pose, cut with the game's own
 * first-person lens (eye height aside: the panorama's camera is 2.44 m up, the game's eye 1.8 m; 65 deg vertical, 5 deg
 * look-down) at the pose's heading, at the size of the game frame, as `<out>/<pose>/pano.png` and `pano.json`.
 *
 *   [DEPTH_POSES=a,b] node --import tsx scripts/look/street-depth-pano.ts <out dir> [--max-dist 25] [--size medium|full] [--width 2880 --height 1800]
 *
 * The cut is taken from the panorama's own position, which is up to --max-dist metres from the rider's pose, so the
 * two frames agree in direction and lens, not in parallax. Recency first (scripts/panoramas/pick.ts), then the nearest.
 */
import '../house-frames/env.ts';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { lngLatToRd } from '../pand-reference/core.ts';
import { cameraRd, listPanosNear, captureYear } from '../panoramas/pick.ts';
import { frameFor, gridConvergenceDeg, PANO_EYE_HEIGHT_M, type FramePose } from '../house-frames/pose.ts';
import { cutPerspective, loadEquirect, type PanoSize } from '../house-frames/photo.ts';
import { DEPTH_POSES } from '../perf/framePoses.ts';
import { FPS_FOV_DEG, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';

const arg = (name: string, d?: string) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : d; };
const out = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '';
if (!out) { console.error('usage: street-depth-pano.ts <out dir> [--max-dist 25] [--size medium|full] [--width 2880 --height 1800]'); process.exit(2); }
const maxDist = Number(arg('max-dist', '25')), size = (arg('size', 'full') as PanoSize), width = Number(arg('width', '2880')), height = Number(arg('height', '1800'));

// DEPTH_POSES=name,name (env) cuts only those poses.
const only = (process.env.DEPTH_POSES ?? '').split(',').filter(Boolean);
for (const pose of DEPTH_POSES.filter(p => !only.length || only.includes(p.name))) {
  const here = lngLatToRd([pose.rider[0], pose.rider[1]]);
  const panos = (await listPanosNear(pose.rider, maxDist)).map(p => { const r = cameraRd(p); return { p, d: Math.hypot(r.x - here.x, r.y - here.y), year: captureYear(p) }; })
    .filter(c => c.d <= maxDist).sort((a, b) => a.d - b.d);
  if (!panos.length) { console.warn(`${pose.name}: no panorama within ${maxDist} m`); continue; }
  // The newest capture year within 8 m of the nearest one; the nearest of that year.
  const nearest = panos[0], tier = panos.filter(c => c.d <= nearest.d + 8), newest = Math.max(...tier.map(c => c.year));
  const pick = tier.filter(c => c.year === newest)[0];
  const ll: [number, number] = [pick.p.geometry.coordinates[0], pick.p.geometry.coordinates[1]];
  const fp: FramePose = { rd: lngLatToRd(ll), lngLat: ll, eyeHeightM: PANO_EYE_HEIGHT_M, cameraNap: null, headingDeg: pose.bearing, lookDownDeg: FPS_LOOK_DOWN_DEG, vfovDeg: FPS_FOV_DEG, width, height, clipped: [] };
  const img = await loadEquirect(pick.p, size);
  if (!img) { console.warn(`${pose.name}: panorama ${pick.p.pano_id} did not load`); continue; }
  const cut = cutPerspective(img, frameFor(fp), gridConvergenceDeg(ll));
  const dir = path.join(out, pose.name);
  fs.mkdirSync(dir, { recursive: true });
  await sharp(Buffer.from(cut.data), { raw: { width: cut.width, height: cut.height, channels: 3 } }).png().toFile(path.join(dir, 'pano.png'));
  const note = { pose: pose.name, panoId: pick.p.pano_id, timestamp: pick.p.timestamp, missionYear: pick.year, distM: +pick.d.toFixed(1), panoLngLat: ll, cutSize: [width, height], vfovDeg: FPS_FOV_DEG, lookDownDeg: FPS_LOOK_DOWN_DEG, headingDeg: pose.bearing, candidates: panos.slice(0, 8).map(c => ({ id: c.p.pano_id, year: c.year, ts: c.p.timestamp, distM: +c.d.toFixed(1) })),
    caveat: 'cut from the panorama\'s own position (eye 2.44 m), not the rider\'s (1.8 m): same heading and lens, different parallax' };
  fs.writeFileSync(path.join(dir, 'pano.json'), JSON.stringify(note, null, 1));
  console.log(pose.name, JSON.stringify({ panoId: note.panoId, ts: note.timestamp, distM: note.distM }));
}
