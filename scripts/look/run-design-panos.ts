/**
 * Lane A2 (`?runDesign`, 2026-12-12): two oblique views of each named run (members from run-design-census.ts --json),
 * cut from the nearest city panorama (open data, data.amsterdam.nl), looking 14 m either way along the run and up 12 deg,
 * to read whether the real row's floor lines and cornice are continuous.
 *
 *   node --import tsx scripts/look/run-design-panos.ts <census dir holding <tile>-before.json> <out dir> 8413-5385:22tm8n [...]
 */
import '../house-frames/env.ts';
import fs from 'node:fs';
import sharp from 'sharp';
import { lngLatToRd, rdToLngLat } from '../pand-reference/core.ts';
import { cameraRd, listPanosNear, captureYear } from '../panoramas/pick.ts';
import { frameFor, gridConvergenceDeg, PANO_EYE_HEIGHT_M, type FramePose } from '../house-frames/pose.ts';
import { cutPerspective, loadEquirect } from '../house-frames/photo.ts';
const [base, out] = process.argv.slice(2, 4).map(d => d.replace(/\/?$/, '/'));
const runs = process.argv.slice(4).map(a => a.split(':') as [string, string]);
fs.mkdirSync(out, { recursive: true });
for (const [tile, run] of runs) {
  const d = JSON.parse(fs.readFileSync(`${base}${tile}-before.json`, 'utf8'));
  const ps = d.pands.filter((p: any) => p.run === run);
  const rd = ps.map((p: any) => lngLatToRd([p.at[0], p.at[1]]));
  const mx = rd.reduce((s: number, r: any) => s + r.x, 0) / rd.length, my = rd.reduce((s: number, r: any) => s + r.y, 0) / rd.length;
  // principal axis
  let sxx = 0, sxy = 0, syy = 0; for (const r of rd) { const dx = r.x - mx, dy = r.y - my; sxx += dx * dx; sxy += dx * dy; syy += dy * dy; }
  const th = 0.5 * Math.atan2(2 * sxy, sxx - syy), ux = Math.cos(th), uy = Math.sin(th);
  // the member nearest the centre
  const c = rd.reduce((b: any, r: any) => Math.hypot(r.x - mx, r.y - my) < Math.hypot(b.x - mx, b.y - my) ? r : b, rd[0]);
  const ll = rdToLngLat(c);
  const panos = (await listPanosNear([ll[0], ll[1]], 30)).map(p => { const r = cameraRd(p); return { p, r, d: Math.hypot(r.x - c.x, r.y - c.y), year: captureYear(p) }; }).sort((a, b) => a.d - b.d);
  if (!panos.length) { console.log(run, 'no pano'); continue; }
  const newest = Math.max(...panos.filter(q => q.d <= panos[0].d + 8).map(q => q.year)), pick = panos.filter(q => q.d <= panos[0].d + 8 && q.year === newest)[0];
  const img = await loadEquirect(pick.p, 'medium');
  if (!img) { console.log(run, 'no image'); continue; }
  const pll: [number, number] = [pick.p.geometry.coordinates[0], pick.p.geometry.coordinates[1]];
  for (const s of [-1, 1]) {
    const tx = c.x + s * Number(process.env.ALONG_M ?? 14) * ux, ty = c.y + s * Number(process.env.ALONG_M ?? 14) * uy, hd = (Math.atan2(tx - pick.r.x, ty - pick.r.y) * 180 / Math.PI + 360) % 360;
    const fp: FramePose = { rd: lngLatToRd(pll), lngLat: pll, eyeHeightM: PANO_EYE_HEIGHT_M, cameraNap: null, headingDeg: hd, lookDownDeg: -Number(process.env.LOOK_UP_DEG ?? 12), vfovDeg: 70, width: 1400, height: 1000, clipped: [] };
    console.log(`pose ${run}-${s > 0 ? 'b' : 'a'} at [${pll[0].toFixed(6)}, ${pll[1].toFixed(6)}] heading ${Math.round(hd)}`);
    const cut = cutPerspective(img, frameFor(fp), gridConvergenceDeg(pll));
    await sharp(Buffer.from(cut.data), { raw: { width: cut.width, height: cut.height, channels: 3 } }).jpeg({ quality: 80 }).toFile(`${out}${run}-${s > 0 ? 'b' : 'a'}${process.env.LOOK_UP_DEG ? '-up' : ''}.jpg`);
  }
  console.log(run, pick.p.pano_id, pick.year, pick.d.toFixed(1));
}
