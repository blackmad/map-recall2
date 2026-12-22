/**
 * The street photos of houses that have no model yet: each front found from its BAG outline, the best panorama picked by itself,
 * the wall laid flat under a metre grid (s from the viewer's left end of the front, y over the pavement). One sheet for a row, so
 * its storeys, windows and gables can be read off as numbers.
 *
 *   node --import tsx scripts/landmarks/front-photo.ts --out=artifacts/row.png 0363100012175168 0363100012167974 …
 *     --px=<n>       pixels a metre (default 48)             --pad=<m>   what to show past each end (default 0.8)
 *     --facing=<deg> the bearing the fronts face, for corner houses        --top=<m>  show up to here (default the roof + 2.5)
 *     --rank=<k>     the k-th best panorama instead of the best (0); --pano=<id> this one; --list names the best eight
 *     --street       from the car right in front, for doors and shops, or where stalls or trees hide the far view
 *     --mission=<s>  only panoramas whose id contains this (one drive, one light, along a whole row)
 *     --closer=<m>   the car stood this much nearer than published: 0.2 m at 4 m is 5 % on every size, 0.7 m on a cornice. Check one
 *                    height against the 3DBAG roof (attributes in the footprints file) before measuring
 *     --lift=<m>     the camera's height over the pavement, when the grid stands off the ground in the photo
 *     --line=x1,y1,x2,y2  this stretch of the outline instead (RD, the viewer's left end first): a block behind several old fronts
 * Prints one line a house: id, front length, height, the front's ends in RD, panorama. With a model: `front-pair.ts`.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {findPands, neighbourhood, normId, rdToLngLat, type Footprint} from '../pand-reference/core.ts';
import {options, pickWall} from '../pand-reference/select.ts';
import {CAR_CAMERA_M, eyeOver, fromTheStreet, labelSvg, localFrame, panosOfFront, photoOfFront, streetNap, type FrontLine} from './frontPhoto.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), num = (k: string, d: number) => Number(arg(k) ?? d);
const ids = process.argv.slice(2).filter(a => !a.startsWith('--')).map(normId), px = num('px', 48), pad = num('pad', 0.8);
if (!ids.length) throw Error('name one or more BAG pand ids');
if (arg('facing')) options.preferBearingDeg = Number(arg('facing'));
const found = await findPands(ids);

async function tile(id: string, fp: Footprint) {
  const mid = {x: fp.ring.reduce((t, p) => t + p.x, 0) / fp.ring.length, y: fp.ring.reduce((t, p) => t + p.y, 0) / fp.ring.length};
  const cut = arg('line')?.split(',').map(Number);
  const {wall, note} = cut ? {wall: {a: {x: cut[0], y: cut[1]}, b: {x: cut[2], y: cut[3]}, len: Math.hypot(cut[2] - cut[0], cut[3] - cut[1])}, note: ''} : await pickWall(fp, await neighbourhood(mid));
  if (!wall) return {id, note};
  // the wall runs counter-clockwise round the outline: seen from outside, its first end is the viewer's left
  const f = localFrame(rdToLngLat(mid)), line: FrontLine = {a: f.fromRd(wall.a), b: f.fromRd(wall.b)};
  const street = process.argv.includes('--street'), all = await panosOfFront(f, line, wall.len / 2, 60, street ? 1.5 : 4), ground = streetNap(all) ?? 0.8;
  const panos = (street ? fromTheStreet(all) : all).filter(p => p.id.includes(arg('mission') ?? ''));
  if (process.argv.includes('--list')) for (const p of panos.slice(0, 8)) console.log(`  ${p.id} ${p.date} ${p.out.toFixed(0)} m off, ${p.aside.toFixed(1)} m aside${p.boat ? ', boat' : ''}`);
  const p = arg('pano') ? panos.find(q => q.id === arg('pano')) : panos[num('rank', 0)];
  if (!p) return {id, note: 'no panorama in front of it'};
  const top = num('top', fp.height + 2.5), eye = num('lift', street ? CAR_CAMERA_M : eyeOver(p, ground)), closer = num('closer', 0), l = Math.hypot(line.b[0] - line.a[0], line.b[1] - line.a[1]);
  // the wall's outward normal is (-uz, ux): a camera `closer` metres nearer than its published place
  const cam = {...p, at: [p.at[0] + (line.b[1] - line.a[1]) / l * closer, p.at[1] - (line.b[0] - line.a[0]) / l * closer] as [number, number]};
  const photo = await photoOfFront(line, cam, eye, [-pad, wall.len + pad], [0, top], px);
  if (!photo) return {id, note: `${p.id}: no picture`};
  const rd = (q: {x: number; y: number}) => `${q.x.toFixed(2)},${q.y.toFixed(2)}`;
  const png = await sharp(photo.png).composite([{input: labelSvg(`${id.slice(-8)} ${p.date.slice(0, 7)} ${p.out.toFixed(0)}m${p.boat ? ' boat' : ''}`, photo.width), top: 0, left: 0}]).png().toBuffer();
  return {id, png, width: photo.width, height: photo.height, note: `front ${wall.len.toFixed(2)} m, ${fp.height.toFixed(1)} m high, RD ${rd(wall.a)} to ${rd(wall.b)}, ${p.id} ${p.date} ${p.out.toFixed(0)} m off, camera ${eye.toFixed(2)} m up`};
}
const tiles: {png: Buffer; width: number; height: number}[] = [];
for (const id of ids) {
  const fp = found.get(id), t = fp ? await tile(id, fp) : {id, note: 'not in the building tiles'};
  console.log(id, t.note);
  if ('png' in t && t.png) tiles.push({png: t.png, width: t.width!, height: t.height!});
}
// a row of houses stands on one line: tiles side by side, feet level, a new line past 2000 px
const lines: (typeof tiles)[] = [[]];
for (const t of tiles) { const l = lines[lines.length - 1]; if (l.length && l.reduce((w, q) => w + q.width + 6, 0) + t.width > 2000) lines.push([t]); else l.push(t); }
if (tiles.length) {
  const hs = lines.map(l => Math.max(...l.map(t => t.height)) + 6), out = path.resolve(arg('out') ?? 'artifacts/front-photo.png');
  let y = 0;
  const put = lines.flatMap((l, k) => { let x = 0; const foot = y + hs[k] - 6; y += hs[k]; return l.map(t => { const at = {input: t.png, left: x, top: foot - t.height}; x += t.width + 6; return at; }); });
  fs.mkdirSync(path.dirname(out), {recursive: true});
  await sharp({create: {width: Math.max(...lines.map(l => l.reduce((w, t) => w + t.width + 6, 0))), height: y, channels: 3, background: '#fff'}}).composite(put).png().toFile(out);
  console.log(out);
}
