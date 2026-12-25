/**
 * Measures the doors marked on a street photo (the city's panorama thumbnail: `?width=1280&aspect=2.4&horizon=0.6` with the `fov` and `heading`
 * of the view, a cylinder, so pixels are even steps of angle; `horizon` counts from the bottom; camera about 2.2 m over the street) on the model that stands there, and writes `scripts/landmarks/<id>-doors.json` for photo-doors.ts.
 *
 *   node --import tsx scripts/landmarks/door-from-photo.ts <marks.json> [--dry]
 *
 * marks.json: {"<id>": {"views": [{pano, date, heading, fov}], "doors": [{"v": 0, "box": [left, top, right, bottom], ...PhotoDoor fields}]}}, in
 * picture pixels. The rays through the middle of the box and its two sides meet the wall 1 m over the pavement: that gives the place, the way
 * the wall faces, and the width; the top of the box gives the height. `w`, `h`, `bearing` or `sill` stated on a mark win over the measured ones.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import {cast} from '../../src/canalRecall/landmarks/wallOpenings';
import {allSpecs, ROOT} from '../lib/placedFootprints';
import {placedSoup} from './blank-walls';
import {photoDoorsFile, type PhotoDoor} from './photo-doors';

type Mark = Partial<PhotoDoor> & {v?: number; box: [number, number, number, number]; leaf: string};
type View = {pano: string; date: string; heading: number; fov: number};
const EYE = 2.2, WIDE = 1280, HORIZON = 0.4 * Math.round(WIDE / 2.4), RAD = Math.PI / 180, KY = 110_574, marks = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) as Record<string, {views: View[]; doors: Mark[]}>, dry = process.argv.includes('--dry');
const where = async (pano: string) => (await (await fetch(`https://api.data.amsterdam.nl/panorama/panoramas/${pano}/?format=json`)).json() as {geometry: {coordinates: number[]}}).geometry.coordinates;

for (const [id, {views, doors}] of Object.entries(marks)) {
  const spec = allSpecs().find(s => s.id === id); if (!spec) { console.log(id, 'no such model'); continue; }
  const {soup, anchor} = await placedSoup(spec, path.join(ROOT, 'public/canal-drive', spec.modelUrl.replace(/^\.\//, '').replace(/\?.*$/, ''))), kx = 111_320 * Math.cos(anchor[1] * Math.PI / 180);
  const n = soup.indices.length, tris = new Float32Array(n * 3), none = new Array<string>(n / 3).fill(''); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) tris[i * 3 + j] = soup.positions[soup.indices[i] * 3 + j];
  const out: PhotoDoor[] = [];
  for (const [i, m] of doors.entries()) {
    const view = views[m.v ?? 0], [lng, lat] = await where(view.pano), px = (lng - anchor[0]) * kx, pz = (anchor[1] - lat) * KY, step = view.fov / WIDE * RAD, {v: _v, box: [x0, y0, x1, y1], ...said} = m;
    const ray = (x: number) => { const a = view.heading * Math.PI / 180 + (x - WIDE / 2) * step; return new T.Vector3(Math.sin(a), 0, -Math.cos(a)); };
    const hit = (x: number, y = 1) => { const d = ray(x), r = cast(tris, none, new T.Vector3(px, y, pz), d, 120); return r ? new T.Vector3(px, 0, pz).addScaledVector(d, r.d) : null; };
    const mid = (x0 + x1) / 2, c = hit(mid);
    if (!c) { console.log(id, i, 'the ray misses the model'); continue; }
    // the way the wall faces: the commonest direction of the surfaces met across the door and a little beside it
    let bearing = said.bearing; if (bearing === undefined) {
      const reach = Math.max(24, (x1 - x0) * 0.8), found: {b: number; n: number}[] = [];
      for (let k = -12; k <= 12; k++) for (const y of [0.6, 1.3, 2]) {
        const p = hit(mid + reach * k / 12 - 1.5, y), q = hit(mid + reach * k / 12 + 1.5, y); if (!p || !q || p.distanceTo(q) > 1 || p.distanceTo(c) > 4) continue;
        const t = q.sub(p).normalize(), b = (Math.atan2(-t.z, -t.x) * 180 / Math.PI + 360) % 360, same = found.find(f => Math.abs((f.b - b + 540) % 360 - 180) < 3); if (same) same.n++; else found.push({b, n: 1});
      }
      found.sort((x, y) => y.n - x.n); if (!found.length) { console.log(id, i, 'no wall there: state its bearing'); continue; }
      if (found[1] && found[1].n > found[0].n * 0.6) console.log(id, i, 'two directions:', found.slice(0, 3).map(f => `${f.b.toFixed(0)} x${f.n}`).join(', '));
      bearing = +found[0].b.toFixed(1);
    }
    const b = bearing * Math.PI / 180, normal = new T.Vector3(Math.sin(b), 0, -Math.cos(b)), eye = new T.Vector3(px, 0, pz), toWall = c.clone().sub(eye).dot(normal), on = (x: number) => { const d = ray(x); return eye.clone().addScaledVector(d, toWall / d.dot(normal)); };
    const door = (v: number, least: number) => +Math.max(v, least).toFixed(2); // a leaf seen at a slant or behind a hedge measures small
    const depth = c.distanceTo(eye), up = (y: number) => EYE + Math.tan((HORIZON - y) * step) * depth, w = said.w ?? door(on(x0).distanceTo(on(x1)), 0.85), foot = up(y1), topY = up(y0), sill = said.sill ?? 0, h = said.h ?? door(topY - foot, 2.05);
    console.log(id, i, `w ${w} h ${h} foot ${foot.toFixed(2)} bearing ${bearing} at ${depth.toFixed(0)} m`);
    out.push({at: [+(anchor[0] + c.x / kx).toFixed(7), +(anchor[1] - c.z / KY).toFixed(7)], bearing, photo: view.pano, date: view.date, w, h, ...(sill ? {sill} : {}), ...said} as PhotoDoor);
  }
  if (!dry && out.length) fs.writeFileSync(photoDoorsFile(ROOT, id), JSON.stringify({doors: out}, null, 1) + '\n');
}
