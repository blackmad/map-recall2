/**
 * Lane blank-walls (2026-12-12): city panorama cuts (data.amsterdam.nl, CC BY 4.0) for walls the game draws blank.
 *
 *   node --import tsx scripts/look/blank-walls-panos.ts <out dir> pose <name> <lng> <lat> <headingDeg> [vfov]
 *       the capture nearest a rider, cut along the heading (the note's own view)
 *   node --import tsx scripts/look/blank-walls-panos.ts <out dir> wall <name> <midLng> <midLat> <facesDeg> <lenM> <topM> [--id panoId]
 *       a capture in front of the wall (on its outward side, 6-45 m from its middle, the one nearest the wall's normal
 *       among the newest year within 8 m of the best), aimed at the wall's middle, vfov sized to hold the wall
 *
 * One capture at a time; the cache is PAND_REFERENCE_CACHE. A json beside each cut names the panorama, date, distance.
 */
import '../house-frames/env.ts';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { lngLatToRd } from '../pand-reference/core.ts';
import { cameraRd, listPanosNear, captureYear } from '../panoramas/pick.ts';
import { frameFor, gridConvergenceDeg, PANO_EYE_HEIGHT_M, type FramePose } from '../house-frames/pose.ts';
import { cutPerspective, loadEquirect } from '../house-frames/photo.ts';
import { FPS_FOV_DEG, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';

const [out, mode, name, ...a] = process.argv.slice(2);
const W = 1200, H = 900;
fs.mkdirSync(out, { recursive: true });
const idArg = (() => { const i = a.indexOf('--id'); return i >= 0 ? a[i + 1] : undefined; })();

async function cut(pick: { p: any; d: number }, heading: number, lookDown: number, vfov: number, extra: Record<string, unknown>) {
  const at: [number, number] = [pick.p.geometry.coordinates[0], pick.p.geometry.coordinates[1]];
  const fp: FramePose = { rd: lngLatToRd(at), lngLat: at, eyeHeightM: PANO_EYE_HEIGHT_M, cameraNap: null, headingDeg: heading, lookDownDeg: lookDown, vfovDeg: vfov, width: W, height: H, clipped: [] };
  const img = await loadEquirect(pick.p, 'full');
  if (!img) { console.warn(`${name}: ${pick.p.pano_id} did not load`); return; }
  const c = cutPerspective(img, frameFor(fp), gridConvergenceDeg(at));
  await sharp(Buffer.from(c.data), { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 82 }).toFile(path.join(out, `${name}.jpg`));
  const meta = { name, panoId: pick.p.pano_id, timestamp: pick.p.timestamp, distM: +pick.d.toFixed(1), panoLngLat: at, headingDeg: +heading.toFixed(1), vfov, ...extra, source: 'data.amsterdam.nl panorama (CC BY 4.0)' };
  fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify(meta, null, 1));
  console.log(JSON.stringify(meta));
}

if (mode === 'pose') {
  const [lng, lat, heading, vfov] = a.map(Number);
  const here = lngLatToRd([lng, lat]);
  const panos = (await listPanosNear([lng, lat], 25)).map(p => { const r = cameraRd(p); return { p, d: Math.hypot(r.x - here.x, r.y - here.y), year: captureYear(p) }; }).sort((x, y) => x.d - y.d);
  const near = panos.filter(c => c.d <= panos[0].d + 5), newest = Math.max(...near.map(c => c.year));
  const pick = idArg ? panos.find(c => c.p.pano_id === idArg)! : near.find(c => c.year === newest)!;
  if (!pick) { console.warn(`${name}: no panorama`); process.exit(0); }
  await cut(pick, heading, FPS_LOOK_DOWN_DEG, vfov || FPS_FOV_DEG, { rider: [lng, lat] });
} else if (mode === 'wall') {
  const [lng, lat, faces, lenM, topM] = a.slice(0, 5).map(Number);
  const mid = lngLatToRd([lng, lat]), nx = Math.sin(faces * Math.PI / 180), ny = Math.cos(faces * Math.PI / 180);
  const all = (await listPanosNear([lng, lat], 45)).map(p => {
    const r = cameraRd(p), dx = r.x - mid.x, dy = r.y - mid.y, d = Math.hypot(dx, dy);
    return { p, d, cos: d > 0 ? (dx * nx + dy * ny) / d : 0, year: captureYear(p) };
  }).filter(c => c.d >= 6 && c.d <= 45 && c.cos > 0.35);
  if (!all.length) { console.warn(`${name}: no panorama in front of the wall`); fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify({ name, panoId: null, reason: 'no capture 6-45 m on the wall side' })); process.exit(0); }
  // Score: near the normal and not too far; then newest year among those within 8 m of the best score's distance.
  const score = (c: typeof all[number]) => c.d * (1.6 - c.cos);
  all.sort((x, y) => score(x) - score(y));
  const best = all[0], near = all.filter(c => Math.abs(c.d - best.d) <= 8 && c.cos > best.cos - 0.25), newest = Math.max(...near.map(c => c.year));
  const pick = idArg ? all.find(c => c.p.pano_id === idArg)! : near.find(c => c.year === newest)!;
  const r = cameraRd(pick.p), heading = ((Math.atan2(mid.x - r.x, mid.y - r.y) * 180 / Math.PI) + 360) % 360;
  // Hold the wall: half its height above the eye, its length across (at the distance), clamped 50-95 deg.
  const up = Math.atan2(Math.max(3, topM) - PANO_EYE_HEIGHT_M, pick.d) * 180 / Math.PI, across = 2 * Math.atan2(lenM / 2, pick.d) * 180 / Math.PI * H / W;
  const vfov = Math.min(Number(process.env.PANO_MAX_VFOV ?? 95), Math.max(50, Math.max(up * 2 + 10, across + 10)));
  await cut(pick, heading, -Math.min(25, up / 2), vfov, { wallMid: [lng, lat], facesDeg: faces, lenM, topM, cosToNormal: +pick.cos.toFixed(2), pitchUpDeg: +Math.min(25, up / 2).toFixed(2) });
}
