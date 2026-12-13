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
 *
 * `--upper` (round 53, `returns.upper`): one cut per painted edge, `<face>__<pand6>__<street>__<facesDeg>/upper.png`.
 * The frame pose cannot pitch up (house-frames/pose.ts fits a tall wall by widening the lens), so the cut is the widest
 * lens (`LENS.maxVfovDeg`) at the least look-down with the street below the horizon cropped away: the upper storeys
 * whole. pano.json records the edge's grid (bays x storeys) the read is checked against.
 */
import '../house-frames/env.ts';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { lngLatToRd, rdToLngLat } from '../../src/canalRecall/facade/rdNew.ts';
import { cameraRd, listPanosNear, captureYear } from '../panoramas/pick.ts';
import { bearingTo, frameFor, gridConvergenceDeg, LENS, PANO_EYE_HEIGHT_M, type FramePose } from '../house-frames/pose.ts';
import { cutPerspective, loadEquirect, type PanoSize } from '../house-frames/photo.ts';
import { FPS_FOV_DEG, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';
import type { ReturnReport } from '../../src/canalRecall/blockFace/returnGrid.ts';

const args = process.argv.slice(2), flag = (n: string, d: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args.splice(i, 2)[1] : d; };
const size = flag('size', 'medium') as PanoSize;
// A return whose ground a shop already wraps (kitRetail corner shop) takes no statement: skip it.
const skipShop = args.includes('--skip-shop') && !!args.splice(args.indexOf('--skip-shop'), 1);
const upper = args.includes('--upper') && !!args.splice(args.indexOf('--upper'), 1);
/** The upper cut's vertical field of view (deg): wider than the game lens so three storeys fit from across a street. */
const UPPER_VFOV_DEG = LENS.maxVfovDeg, UPPER_H = 1800, UPPER_KEEP = 0.56;
const [out, ...reports] = args;
if (!out || !reports.length) { console.error('usage: return-ground-panos.ts <out dir> <report.json> [...] [--size medium|full]'); process.exit(2); }

/** The out-point (m from the wall) the panorama is searched around, and the search radius (m). */
const VIEW_OUT_M = 9, SEARCH_M = 30;

for (const file of reports) {
  const report = JSON.parse(fs.readFileSync(file, 'utf8')) as { face?: string; returns?: ReturnReport[] };
  const face = report.face ?? path.basename(['after', 'before'].includes(path.basename(path.dirname(file))) ? path.dirname(path.dirname(file)) : path.dirname(file));
  for (const r of report.returns ?? []) for (const e of r.edges) {
    if (e.skipped || !e.midLngLat || (skipShop && e.ground?.plain === 'shop-on-return') || (upper && !e.windows)) continue;
    const mid = lngLatToRd(e.midLngLat), f = e.facesDeg * Math.PI / 180;
    const view = { x: mid.x + VIEW_OUT_M * Math.sin(f), y: mid.y + VIEW_OUT_M * Math.cos(f) };
    const viewLL = rdToLngLat(view);
    const panos = (await listPanosNear(viewLL, SEARCH_M)).map(p => {
      const c = cameraRd(p), dx = c.x - mid.x, dy = c.y - mid.y, out = dx * Math.sin(f) + dy * Math.cos(f);
      // How square-on the camera sees the wall: the angle between the wall's normal and the camera's direction.
      const obliqueDeg = Math.acos(Math.max(-1, Math.min(1, out / (Math.hypot(dx, dy) || 1)))) * 180 / Math.PI;
      return { p, out, obliqueDeg, d: Math.hypot(c.x - view.x, c.y - view.y), year: captureYear(p) };
    }).filter(c => c.out > 2 && c.obliqueDeg < 60 && c.d <= SEARCH_M);
    const dir = path.join(out, `${face}__${r.pandId.slice(-6)}__${(e.street ?? 'street').replace(/[^\w-]+/g, '-')}${upper ? `__${e.facesDeg}` : ''}`);
    if (!panos.length) { console.warn(`${dir}: no panorama sees the return`); continue; }
    // Square-on first (in 20 degree steps), then the newest year, then the nearest to the out-point.
    panos.sort((a, b) => Math.floor(a.obliqueDeg / 20) - Math.floor(b.obliqueDeg / 20) || b.year - a.year || a.d - b.d);
    const pick = panos[0], ll: [number, number] = [pick.p.geometry.coordinates[0], pick.p.geometry.coordinates[1]];
    const headingDeg = +bearingTo(ll, mid).toFixed(1);
    const fp: FramePose = { rd: lngLatToRd(ll), lngLat: ll, eyeHeightM: PANO_EYE_HEIGHT_M, cameraNap: null, headingDeg, lookDownDeg: upper ? LENS.minLookDownDeg : FPS_LOOK_DOWN_DEG, vfovDeg: upper ? UPPER_VFOV_DEG : FPS_FOV_DEG, width: 1440, height: upper ? UPPER_H : 900, clipped: [] };
    const img = await loadEquirect(pick.p, size);
    if (!img) { console.warn(`${dir}: panorama ${pick.p.pano_id} did not load`); continue; }
    const cut = cutPerspective(img, frameFor(fp), gridConvergenceDeg(ll));
    fs.mkdirSync(dir, { recursive: true });
    const raw = sharp(Buffer.from(cut.data), { raw: { width: cut.width, height: cut.height, channels: 3 } });
    await (upper ? raw.extract({ left: 0, top: 0, width: cut.width, height: Math.round(cut.height * UPPER_KEEP) }) : raw).png().toFile(path.join(dir, upper ? 'upper.png' : 'pano.png'));
    const note = { face, pandId: r.pandId, street: e.street, spanM: e.spanM, facesDeg: e.facesDeg, midLngLat: e.midLngLat, ground: e.ground,
      panoId: pick.p.pano_id, timestamp: pick.p.timestamp, missionYear: pick.year, panoLngLat: ll, headingDeg, wallM: +Math.hypot(fp.rd.x - mid.x, fp.rd.y - mid.y).toFixed(1), obliqueDeg: +pick.obliqueDeg.toFixed(0),
      ...(upper ? { upper: { vfovDeg: UPPER_VFOV_DEG, lookDownDeg: fp.lookDownDeg, keep: UPPER_KEEP, grid: `${e.bays}x${e.storeys}`, storeyM: e.storeyM } } : {}) };
    fs.writeFileSync(path.join(dir, 'pano.json'), JSON.stringify(note, null, 1));
    console.log(path.basename(dir), JSON.stringify({ panoId: note.panoId, ts: note.timestamp, wallM: note.wallM, obliqueDeg: note.obliqueDeg, ground: e.ground?.bays ?? e.ground?.plain }));
  }
}
