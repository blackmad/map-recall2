/**
 * One depth pose cut from a chosen panorama (lane depth-poses2, 2026-12-11): street-depth-pano.ts takes the newest year, which
 * can be a building site or leaf-on; this lists the candidates and cuts the one asked for.
 *   node --import tsx scripts/look/depth-pose-pano-pick.ts <pose name> <out dir> [--year 2020 | --id <panoId>] [--max-dist 25]
 */
import '../house-frames/env.ts';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { lngLatToRd } from '../pand-reference/core.ts';
import { cameraRd, listPanosNear, captureYear } from '../panoramas/pick.ts';
import { frameFor, gridConvergenceDeg, PANO_EYE_HEIGHT_M, type FramePose } from '../house-frames/pose.ts';
import { cutPerspective, loadEquirect } from '../house-frames/photo.ts';
import { DEPTH_POSES } from '../perf/framePoses.ts';
import { FPS_FOV_DEG, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';

const arg = (n: string, d?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const pose = DEPTH_POSES.find(p => p.name === process.argv[2]), out = process.argv[3];
if (!pose || !out) { console.error('usage: depth-pose-pano-pick.ts <pose name> <out dir> [--year Y | --id ID]'); process.exit(2); }
const here = lngLatToRd([pose.rider[0], pose.rider[1]]), maxDist = Number(arg('max-dist', '25'));
const panos = (await listPanosNear(pose.rider, maxDist)).map(p => { const r = cameraRd(p); return { p, d: Math.hypot(r.x - here.x, r.y - here.y), year: captureYear(p) }; }).filter(c => c.d <= maxDist).sort((a, b) => a.d - b.d);
for (const c of panos.slice(0, 12)) console.log(c.p.pano_id, c.p.timestamp, c.d.toFixed(1));
const id = arg('id'), year = arg('year');
const pick = id ? panos.find(c => c.p.pano_id === id) : year ? panos.find(c => c.year === Number(year)) : undefined;
if (!pick) process.exit(0);
const ll: [number, number] = [pick.p.geometry.coordinates[0], pick.p.geometry.coordinates[1]];
const fp: FramePose = { rd: lngLatToRd(ll), lngLat: ll, eyeHeightM: PANO_EYE_HEIGHT_M, cameraNap: null, headingDeg: pose.bearing, lookDownDeg: FPS_LOOK_DOWN_DEG, vfovDeg: FPS_FOV_DEG, width: 2880, height: 1800, clipped: [] };
const img = await loadEquirect(pick.p, 'full');
if (!img) throw new Error('panorama did not load');
const cut = cutPerspective(img, frameFor(fp), gridConvergenceDeg(ll));
const dir = path.join(out, pose.name); fs.mkdirSync(dir, { recursive: true });
await sharp(Buffer.from(cut.data), { raw: { width: cut.width, height: cut.height, channels: 3 } }).png().toFile(path.join(dir, 'pano.png'));
fs.writeFileSync(path.join(dir, 'pano.json'), JSON.stringify({ pose: pose.name, panoId: pick.p.pano_id, timestamp: pick.p.timestamp, distM: +pick.d.toFixed(1), headingDeg: pose.bearing }, null, 1));
console.log('cut', pick.p.pano_id, pick.p.timestamp, pick.d.toFixed(1));
