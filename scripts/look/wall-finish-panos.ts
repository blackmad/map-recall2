/**
 * Lane E (wall finishes, 2026-12-11) step 1: a city panorama cut (data.amsterdam.nl, open data) aimed at each sampled
 * building, to read what its wall surface really is (painted brick, smooth stucco, scored stucco, rendered block, brick).
 *
 *   node --import tsx scripts/look/wall-finish-panos.ts <out dir> <name>:<lat>,<lng>[:<vfov>] ...
 *
 * The nearest capture 8-45 m from the point is aimed at it (heading from the camera to the point), 1200 x 900 JPEG,
 * looking 10 deg up. A json beside each cut names the panorama, its date and distance.
 */
import '../house-frames/env.ts';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { lngLatToRd } from '../pand-reference/core.ts';
import { cameraRd, listPanosNear, captureYear } from '../panoramas/pick.ts';
import { frameFor, gridConvergenceDeg, PANO_EYE_HEIGHT_M, type FramePose } from '../house-frames/pose.ts';
import { cutPerspective, loadEquirect } from '../house-frames/photo.ts';

const [out, ...specs] = process.argv.slice(2);
if (!out || !specs.length) { console.error('usage: wall-finish-panos.ts <out dir> <name>:<lat>,<lng>[:<vfov>] ...'); process.exit(2); }
const W = 1200, H = 900;
fs.mkdirSync(out, { recursive: true });
for (const spec of specs) {
  const [name, ll, vfov] = spec.split(':');
  const [lat, lng] = ll.split(',').map(Number);
  const here = lngLatToRd([lng, lat]);
  const panos = (await listPanosNear([lng, lat], 45)).map(p => { const r = cameraRd(p); return { p, r, d: Math.hypot(r.x - here.x, r.y - here.y), year: captureYear(p) }; })
    .filter(c => c.d <= 45 && c.d >= 8).sort((a, b) => a.d - b.d);
  if (!panos.length) { console.warn(`${name}: no panorama 8-45 m away`); continue; }
  // The newest capture among those within 6 m of the nearest.
  const near = panos.filter(c => c.d <= panos[0].d + 6), newest = Math.max(...near.map(c => c.year)), pick = near.find(c => c.year === newest)!;
  const at: [number, number] = [pick.p.geometry.coordinates[0], pick.p.geometry.coordinates[1]];
  const heading = ((Math.atan2(here.x - pick.r.x, here.y - pick.r.y) * 180 / Math.PI) + 360) % 360;
  const fp: FramePose = { rd: lngLatToRd(at), lngLat: at, eyeHeightM: PANO_EYE_HEIGHT_M, cameraNap: null, headingDeg: heading, lookDownDeg: -10, vfovDeg: Number(vfov ?? 60), width: W, height: H, clipped: [] };
  const img = await loadEquirect(pick.p, 'full');
  if (!img) { console.warn(`${name}: ${pick.p.pano_id} did not load`); continue; }
  const cut = cutPerspective(img, frameFor(fp), gridConvergenceDeg(at));
  await sharp(Buffer.from(cut.data), { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 82 }).toFile(path.join(out, `${name}.jpg`));
  fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify({ name, panoId: pick.p.pano_id, timestamp: pick.p.timestamp, distM: +pick.d.toFixed(1), panoLngLat: at, headingDeg: +heading.toFixed(1), source: 'data.amsterdam.nl panorama (CC BY 4.0)' }, null, 1));
  console.log(name, pick.p.pano_id, pick.p.timestamp, `${pick.d.toFixed(1)} m`, `${heading.toFixed(0)} deg`);
}
