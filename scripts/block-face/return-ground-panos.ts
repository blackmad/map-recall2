/**
 * Panorama cuts for reading block-face returns' ground storeys (lane return-ground round 2, `returns[].ground` in a
 * face's intent, blockFace/intent.ts ReturnGroundStatement). For each painted return in the given compile reports
 * (report.json from scripts/block-face/compile.ts or scripts/look/return-grid-cmp.ts; the edge's `midLngLat`, pass 5)
 * the Amsterdam city panorama (data.amsterdam.nl, open data) that sees the return best: within 30 m of a point 9 m
 * out from the return's middle, preferring a camera that looks at the wall square-on, then the recent capture, then the
 * near one; cut at the game's first-person lens, looking at the return's middle, as
 * `<out>/<face>__<pand6>__<street>/pano.png` and `pano.json` (the panorama id and date the statement cites).
 *
 *   node --import tsx scripts/block-face/return-ground-panos.ts <out dir> <report.json> [<report.json> ...] [--size medium|full] [--skip-shop]
 *
 * A reader writes what the cut shows into the house's `returns.ground` with `evidence: {source: 'panorama', pano,
 * capturedAt, readBy, read}`; a cut that does not show the return's ground (trees, vans, too oblique) states nothing.
 */
import '../house-frames/env.ts';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { lngLatToRd, rdToLngLat } from '../../src/canalRecall/facade/rdNew.ts';
import { cameraRd, listPanosNear, captureYear } from '../panoramas/pick.ts';
import { bearingTo, frameFor, gridConvergenceDeg, PANO_EYE_HEIGHT_M, type FramePose } from '../house-frames/pose.ts';
import { cutPerspective, loadEquirect, type PanoSize } from '../house-frames/photo.ts';
import { FPS_FOV_DEG, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';
import type { ReturnReport } from '../../src/canalRecall/blockFace/returnGrid.ts';

const args = process.argv.slice(2), flag = (n: string, d: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args.splice(i, 2)[1] : d; };
const size = flag('size', 'medium') as PanoSize;
// A return whose ground a shop already wraps (kitRetail corner shop) takes no statement: skip it.
const skipShop = args.includes('--skip-shop') && !!args.splice(args.indexOf('--skip-shop'), 1);
const [out, ...reports] = args;
if (!out || !reports.length) { console.error('usage: return-ground-panos.ts <out dir> <report.json> [...] [--size medium|full]'); process.exit(2); }

/** The out-point (m from the wall) the panorama is searched around, and the search radius (m). */
const VIEW_OUT_M = 9, SEARCH_M = 30;

for (const file of reports) {
  const report = JSON.parse(fs.readFileSync(file, 'utf8')) as { face?: string; returns?: ReturnReport[] };
  const face = report.face ?? path.basename(['after', 'before'].includes(path.basename(path.dirname(file))) ? path.dirname(path.dirname(file)) : path.dirname(file));
  for (const r of report.returns ?? []) for (const e of r.edges) {
    if (e.skipped || !e.midLngLat || (skipShop && e.ground?.plain === 'shop-on-return')) continue;
    const mid = lngLatToRd(e.midLngLat), f = e.facesDeg * Math.PI / 180;
    const view = { x: mid.x + VIEW_OUT_M * Math.sin(f), y: mid.y + VIEW_OUT_M * Math.cos(f) };
    const viewLL = rdToLngLat(view);
    const panos = (await listPanosNear(viewLL, SEARCH_M)).map(p => {
      const c = cameraRd(p), dx = c.x - mid.x, dy = c.y - mid.y, out = dx * Math.sin(f) + dy * Math.cos(f);
      // How square-on the camera sees the wall: the angle between the wall's normal and the camera's direction.
      const obliqueDeg = Math.acos(Math.max(-1, Math.min(1, out / (Math.hypot(dx, dy) || 1)))) * 180 / Math.PI;
      return { p, out, obliqueDeg, d: Math.hypot(c.x - view.x, c.y - view.y), year: captureYear(p) };
    }).filter(c => c.out > 2 && c.obliqueDeg < 60 && c.d <= SEARCH_M);
    const dir = path.join(out, `${face}__${r.pandId.slice(-6)}__${(e.street ?? 'street').replace(/[^\w-]+/g, '-')}`);
    if (!panos.length) { console.warn(`${dir}: no panorama sees the return`); continue; }
    // Square-on first (in 20 degree steps), then the newest year, then the nearest to the out-point.
    panos.sort((a, b) => Math.floor(a.obliqueDeg / 20) - Math.floor(b.obliqueDeg / 20) || b.year - a.year || a.d - b.d);
    const pick = panos[0], ll: [number, number] = [pick.p.geometry.coordinates[0], pick.p.geometry.coordinates[1]];
    const headingDeg = +bearingTo(ll, mid).toFixed(1);
    const fp: FramePose = { rd: lngLatToRd(ll), lngLat: ll, eyeHeightM: PANO_EYE_HEIGHT_M, cameraNap: null, headingDeg, lookDownDeg: FPS_LOOK_DOWN_DEG, vfovDeg: FPS_FOV_DEG, width: 1440, height: 900, clipped: [] };
    const img = await loadEquirect(pick.p, size);
    if (!img) { console.warn(`${dir}: panorama ${pick.p.pano_id} did not load`); continue; }
    const cut = cutPerspective(img, frameFor(fp), gridConvergenceDeg(ll));
    fs.mkdirSync(dir, { recursive: true });
    await sharp(Buffer.from(cut.data), { raw: { width: cut.width, height: cut.height, channels: 3 } }).png().toFile(path.join(dir, 'pano.png'));
    const note = { face, pandId: r.pandId, street: e.street, spanM: e.spanM, facesDeg: e.facesDeg, midLngLat: e.midLngLat, ground: e.ground,
      panoId: pick.p.pano_id, timestamp: pick.p.timestamp, missionYear: pick.year, panoLngLat: ll, headingDeg, wallM: +Math.hypot(fp.rd.x - mid.x, fp.rd.y - mid.y).toFixed(1), obliqueDeg: +pick.obliqueDeg.toFixed(0) };
    fs.writeFileSync(path.join(dir, 'pano.json'), JSON.stringify(note, null, 1));
    console.log(path.basename(dir), JSON.stringify({ panoId: note.panoId, ts: note.timestamp, wallM: note.wallM, obliqueDeg: note.obliqueDeg, ground: e.ground?.bays ?? e.ground?.plain }));
  }
}
