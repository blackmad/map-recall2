/**
 * Lane C (depth round, 2026-12-11) step 1.3: square-on cuts of 1870-1914 fronts from the city's own panoramas
 * (data.amsterdam.nl, open data; scripts/panoramas/pick.ts), for reading window width per axis, window height per
 * storey, panes and frame width by hand. A 100 px grid is drawn over each cut so the reading is in pixels.
 *
 *   node --import tsx scripts/look/c19-window-panos.ts <out dir> <name>:<lat>,<lng>:<heading>[:<vfov>[:<up>]] ...
 *
 * The newest capture within 15 m of the point is cut at the heading (deg from north), looking <up> deg up (default 8),
 * 1600 x 1200.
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
if (!out || !specs.length) { console.error('usage: c19-window-panos.ts <out dir> <name>:<lat>,<lng>:<heading>[:<vfov>] ...'); process.exit(2); }
const W = 1600, H = 1200;
for (const spec of specs) {
  const [name, ll, h0, vfov, up] = spec.split(':'); let heading = h0;
  const [lat, lng] = ll.split(',').map(Number);
  const here = lngLatToRd([lng, lat]);
  // `auto` heading (pass 2): the point is a building, not a street; take the nearest capture within 60 m whose camera is
  // 12 m or more away, and aim it at the point.
  const auto = heading === 'auto', reach = auto ? 60 : 15;
  const panos = (await listPanosNear([lng, lat], reach)).map(p => { const r = cameraRd(p); return { p, r, d: Math.hypot(r.x - here.x, r.y - here.y), year: captureYear(p) }; })
    .filter(c => c.d <= reach && (!auto || c.d >= 12)).sort((a, b) => auto ? a.d - b.d : b.year - a.year || a.d - b.d);
  if (!panos.length) { console.warn(`${name}: no panorama within ${reach} m`); continue; }
  const pick = panos[0], at: [number, number] = [pick.p.geometry.coordinates[0], pick.p.geometry.coordinates[1]];
  if (auto) heading = String(((Math.atan2(here.x - pick.r.x, here.y - pick.r.y) * 180 / Math.PI) + 360) % 360);
  const fp: FramePose = { rd: lngLatToRd(at), lngLat: at, eyeHeightM: PANO_EYE_HEIGHT_M, cameraNap: null, headingDeg: Number(heading), lookDownDeg: -Number(up ?? 8), vfovDeg: Number(vfov ?? 55), width: W, height: H, clipped: [] };
  const img = await loadEquirect(pick.p, 'full');
  if (!img) { console.warn(`${name}: ${pick.p.pano_id} did not load`); continue; }
  const cut = cutPerspective(img, frameFor(fp), gridConvergenceDeg(at));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x % 100 === 0 || y % 100 === 0) { const i = (y * W + x) * 3; cut.data[i] = 255; cut.data[i + 1] = 255; cut.data[i + 2] = 0; }
  fs.mkdirSync(out, { recursive: true });
  await sharp(Buffer.from(cut.data), { raw: { width: W, height: H, channels: 3 } }).png().toFile(path.join(out, `${name}.png`));
  fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify({ name, panoId: pick.p.pano_id, timestamp: pick.p.timestamp, distM: +pick.d.toFixed(1), panoLngLat: at, headingDeg: Number(heading), vfovDeg: Number(vfov ?? 55), upDeg: Number(up ?? 8), source: 'data.amsterdam.nl panorama (CC BY 4.0)' }, null, 1));
  console.log(name, pick.p.pano_id, pick.p.timestamp, `${pick.d.toFixed(1)} m`);
}
