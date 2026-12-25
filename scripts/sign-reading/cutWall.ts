/** One straight picture of a stretch of wall out of a street panorama, with the building's ends in red and a 0-100 ruler (see cut.ts). */
import fs from 'node:fs';
import sharp from 'sharp';
import {cachedBytes, cachedJson, lngLatToRd, panoTracker, purgeFiles, rdToLngLat, type Rd} from '../pand-reference/core.ts';
import {localFrame} from '../landmarks/frontPhoto.ts';

/** The camera car's mast, and the white strip that holds the ruler (pixels). */
const EYE = 2.44;
export const RULER = 34;
/** A picture: metres s0 to s1 along the wall from `a` (the viewer's left end) to `b`, up to `top`, `px` pixels a metre. */
export interface Cut {key: string; of: string; pand: string; pano: string; date: string; s0: number; s1: number; front: number; top: number; px: number; a: Rd; b: Rd; out: number; aside: number;
  /** Where the camera stood (longitude, latitude) and the panorama's address, so that a cut can be made again with no question to the city's service. */
  cam?: [number, number]; image?: string}
export const rdOf = (rec: any): Rd => lngLatToRd([rec.geometry.coordinates[0], rec.geometry.coordinates[1]]);
const overlay = (w: number, h: number, edges: number[]) => {
  const t = edges.filter(x => x > 0 && x < w).map(x => `<path d="M${x} 0V${h}" stroke="#f00" stroke-width="3"/>`);
  for (let k = 0; k <= 10; k++) { const x = k / 10 * (w - 1); t.push(`<path d="M${x} ${h}v8" stroke="#000" stroke-width="2"/><text x="${x}" y="${h + 26}" text-anchor="${k === 0 ? 'start' : k === 10 ? 'end' : 'middle'}">${k * 10}</text>`); }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h + RULER}" font-family="sans-serif" font-size="18">${t.join('')}</svg>`);
};
export interface Panorama {width: number; height: number; data: Uint8Array}
const decoded = new Map<string, Panorama>();
const STARTED = Date.now();
/** Of the cached files a run touched, those it fetched itself: the cache is shared, and what lay there before stays. */
export const ownFiles = (touched: Iterable<string>): string[] => [...touched].filter(f => { const s = fs.statSync(f, {throwIfNoEntry: false}); return !!s && s.mtimeMs >= STARTED; });
/** A panorama's pixels, the last few kept. `purge` drops the files fetched for the ones before. */
export async function panorama(rec: any, purge = false): Promise<Panorama> {
  const kept = decoded.get(rec.pano_id); if (kept) return kept;
  if (purge) { panoTracker.touched ??= new Set(); await purgeFiles(ownFiles(panoTracker.touched)); panoTracker.touched.clear(); }
  const {data, info} = await sharp(await cachedBytes(rec._links.equirectangular_full.href, '.jpg'), {limitInputPixels: false}).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const img = {width: info.width, height: info.height, data: new Uint8Array(data.buffer, data.byteOffset, data.length)};
  if (decoded.size > 2) decoded.delete(decoded.keys().next().value!);
  decoded.set(rec.pano_id, img);
  return img;
}

/** The wall flat: `at(i)` is column i's place east and north of the camera. One arctangent a column and one a pixel: a city's worth has 10^10 pixels. */
function flat(img: Panorama, W: number, H: number, TOP: number, PX: number, at: (i: number) => [number, number]): Buffer {
  const rgb = Buffer.alloc(W * H * 3), d = img.data, w = img.width, h = img.height;
  for (let i = 0; i < W; i++) {
    const [e, n] = at(i), far = Math.hypot(e, n), x = ((Math.atan2(e, n) / (2 * Math.PI) + 0.5) % 1 + 1) % 1 * w, x0 = Math.floor(x) % w, x1 = (x0 + 1) % w, fx = x - Math.floor(x);
    for (let j = 0; j < H; j++) {
      const y = (0.5 - Math.atan((TOP - (j + 0.5) / PX - EYE) / far) / Math.PI) * h, y0 = Math.floor(y), fy = y - y0, r0 = y0 * w, r1 = Math.min(h - 1, y0 + 1) * w, o = (j * W + i) * 3;
      for (let k = 0; k < 3; k++) rgb[o + k] = (d[(r0 + x0) * 3 + k] * (1 - fx) + d[(r0 + x1) * 3 + k] * fx) * (1 - fy) + (d[(r1 + x0) * 3 + k] * (1 - fx) + d[(r1 + x1) * 3 + k] * fx) * fy;
    }
  }
  return rgb;
}

/** The picture `cut` describes, as a JPEG; `c` is where the camera stood. */
export async function cutPicture(img: Panorama, c: Rd, cut: Pick<Cut, 'a' | 'b' | 's0' | 's1' | 'front' | 'top' | 'px'>): Promise<Buffer> {
  const f = localFrame(rdToLngLat({x: (cut.a.x + cut.b.x) / 2, y: (cut.a.y + cut.b.y) / 2})), a = f.fromRd(cut.a), b = f.fromRd(cut.b), eye = f.fromRd(c), len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const W = Math.round((cut.s1 - cut.s0) * cut.px), H = Math.round(cut.top * cut.px);
  const rgb = flat(img, W, H, cut.top, cut.px, i => { const s = cut.s0 + (i + 0.5) / cut.px; return [a[0] + u[0] * s - eye[0], -(a[1] + u[1] * s - eye[1])]; });
  return sharp(rgb, {raw: {width: W, height: H, channels: 3}}).extend({bottom: RULER, background: '#fff'}).composite([{input: overlay(W, H, [-cut.s0 * cut.px, (cut.front - cut.s0) * cut.px])}]).jpeg({quality: 90}).toBuffer();
}
/** The same picture again from its entry in cuts.json: the panorama comes from the archive on the SSD where there is one, else from the web. */
export async function recut(cut: Cut): Promise<Buffer> {
  const rec = cut.cam && cut.image ? {pano_id: cut.pano, geometry: {coordinates: cut.cam}, _links: {equirectangular_full: {href: cut.image}}} : await cachedJson(`https://api.data.amsterdam.nl/panorama/panoramas/${cut.pano}/?format=json`);
  return cutPicture(await panorama(rec, true), rdOf(rec), cut);
}
