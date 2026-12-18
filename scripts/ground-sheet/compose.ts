// Blind sheets (Lane L): per place one JPEG, the reference on top (orthophoto crop of the aerial's footprint and the
// nearest city panorama), then one row per pose with two panels labelled only "1" and "2". Which side is the after is
// drawn per place from a seeded RNG and written to key.json, never onto the sheet. No ids, flags or names on the sheet.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { OrthoTiles, ORTHO_ATTRIBUTION } from '../own-ground/ortho.ts';
import { panoramas, panoramaImage, type PanoRef } from '../crossings/sources.ts';
import { toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import type { LngLat, Poses } from './poses.ts';
import { DEVICE_POSES, framePath, type Device, type PoseName } from './shoot.ts';

export interface ManifestEntry { id: string; at: LngLat; source: string; poses: Poses; rows: string[]; panorama?: string; ortho: string; frames: Record<string, string> }
export type Manifest = Record<string, ManifestEntry>;
/** n → which panel is the after; `hashes` are the sha1 of the frames as placed in panels 1 and 2, per row. */
export type Key = Record<string, { after: 1 | 2; hashes: Record<string, [string, string]> }>;

const ROW_LABEL: Record<string, string> = { 'desktop-under': 'riding up underneath', 'desktop-top': 'riding on top', 'desktop-air': 'from the air', 'phone-under': 'riding up underneath (phone)' };
const W = 1610, PANEL_W = 800, PANEL_H = 500, GAP = 10, LABEL_H = 30;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (w: number, h: number, s: string, size = 18, fill = '#fff', bg = '#000', op = 0.65) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${bg}" fill-opacity="${op}"/><text x="8" y="${Math.round(h / 2 + size / 3)}" font-size="${size}" font-family="Helvetica" fill="${fill}">${esc(s)}</text></svg>`);
const badge = (s: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><circle cx="28" cy="28" r="25" fill="#000" fill-opacity="0.75" stroke="#fff" stroke-width="3"/><text x="28" y="40" text-anchor="middle" font-size="34" font-weight="bold" font-family="Helvetica" fill="#fff">${s}</text></svg>`);

/** mulberry32 over a hash of (seed, n): the side of the after for place n, the same on every rerun. */
export function afterSide(seed: string, n: number): 1 | 2 {
  let a = createHash('sha1').update(`${seed}:${n}`).digest().readUInt32LE(0);
  a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32 < 0.5 ? 1 : 2;
}
export const sha1 = (b: Buffer) => createHash('sha1').update(b).digest('hex');

/** The reference: an orthophoto crop around the aerial's footprint (north-up) with the rider's stand marked, and a panorama. */
async function reference(p: { poses: Poses }, ortho: OrthoTiles): Promise<{ img: Buffer; panorama?: string; ortho: string }> {
  const a = p.poses.air, sizeM = 150, OW = 560, res = sizeM / OW;
  const [cx, cy0] = toLocal(a.centre[0], a.centre[1]), cy = cy0 + 15, x0 = cx - sizeM / 2, y0 = cy - sizeM / 2;
  const rgb = await ortho.crop(x0, y0, OW, OW, res);
  const px = (q: LngLat) => { const [x, y] = toLocal(q[0], q[1]); return [(x - x0) / res, OW - (y - y0) / res]; };
  const marks: string[] = [];
  for (const [k, r] of [['A', p.poses.under], ['B', p.poses.top]] as const) {
    if (!r) continue;
    const [u, v] = px(r.at), t = (r.heading * Math.PI) / 180, [cu, cv] = [Math.min(OW - 12, Math.max(12, u)), Math.min(OW - 12, Math.max(12, v))];
    marks.push(`<line x1="${cu}" y1="${cv}" x2="${cu + 26 * Math.sin(t)}" y2="${cv - 26 * Math.cos(t)}" stroke="#ffd400" stroke-width="4"/><circle cx="${cu}" cy="${cv}" r="9" fill="#ffd400" stroke="#000" stroke-width="2"/><text x="${cu}" y="${cv + 5}" text-anchor="middle" font-size="13" font-weight="bold" font-family="Helvetica" fill="#000">${k}</text>`);
  }
  const ov = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${OW}" height="${OW}">${marks.join('')}<text x="6" y="${OW - 6}" font-size="11" fill="#fff" font-family="Helvetica">${esc(ORTHO_ATTRIBUTION)} · north up · ${sizeM} m</text></svg>`);
  const left = await sharp(Buffer.from(rgb), { raw: { width: OW, height: OW, channels: 3 } }).composite([{ input: ov }]).png().toBuffer();
  const tiles: sharp.OverlayOptions[] = [{ input: left, left: 0, top: 0 }];
  let pano: PanoRef | undefined;
  const r = p.poses.under;
  try {
    // The nearest panorama to the rider's stand, aimed at the place.
    const near = r ? (await panoramas(r.at, 40, 8)).filter(q => q) : [];
    const list = near.length ? near : await panoramas(a.centre, 80, 8);
    const KX = 111320 * Math.cos((52.37 * Math.PI) / 180), KY = 110540, from = r?.at ?? a.centre;
    pano = list.sort((q, s) => Math.hypot((q.at[0] - from[0]) * KX, (q.at[1] - from[1]) * KY) - Math.hypot((s.at[0] - from[0]) * KX, (s.at[1] - from[1]) * KY))[0];
    if (pano) {
      // Aim the thumbnail along the rider's heading when it stands near the rider, else at the place.
      const d = Math.hypot((pano.at[0] - from[0]) * KX, (pano.at[1] - from[1]) * KY), heading = r && d < 25 ? r.heading : pano.heading;
      pano = { ...pano, heading, thumbnail: pano.thumbnail.replace(/heading=\d+/, `heading=${heading}`) };
      const img = await sharp(await panoramaImage(pano)).resize(W - OW - GAP, OW, { fit: 'cover' }).toBuffer();
      tiles.push({ input: img, left: OW + GAP, top: 0 }, { input: text(W - OW - GAP, 22, `street photo ${pano.taken} · CC BY 4.0 Gemeente Amsterdam`, 12), left: OW + GAP, top: OW - 22 });
    }
  } catch (e) { pano = undefined; console.log(`  panorama failed: ${String(e).slice(0, 100)}`); }
  if (!pano) tiles.push({ input: text(W - OW - GAP, 40, 'no street photo near this place', 16), left: OW + GAP, top: OW / 2 - 20 });
  const img = await sharp({ create: { width: W, height: OW, channels: 3, background: '#202020' } }).composite(tiles).png().toBuffer();
  return { img, ...(pano ? { panorama: `${pano.id} (${pano.taken}, heading ${pano.heading})` } : {}), ortho: `PDOK 8 cm ${sizeM} m north-up crop centred ${15} m north of ${a.centre.join(',')}` };
}

/** Compose place n's sheet from its raw frames. Returns the rows drawn, the key entry and what the reference used. */
export async function composeSheet(n: number, p: { id: string; poses: Poses }, raw: string, out: string, seed: string, ortho: OrthoTiles): Promise<{ rows: string[]; key: Key[string]; ref: { panorama?: string; ortho: string }; missing: string[] }> {
  const after = afterSide(seed, n), tiles: sharp.OverlayOptions[] = [], rows: string[] = [], missing: string[] = [], hashes: Record<string, [string, string]> = {};
  const nn = String(n).padStart(2, '0');
  tiles.push({ input: text(W, 44, `Place ${nn}`, 26, '#fff', '#000', 1), left: 0, top: 0 });
  let y = 44;
  const ref = await reference(p, ortho);
  tiles.push({ input: text(W, LABEL_H, 'reference: aerial photo (A = riding up underneath, B = riding on top; arrows point the way the rider looks) · street photo', 15), left: 0, top: y });
  y += LABEL_H; tiles.push({ input: ref.img, left: 0, top: y }); y += (await sharp(ref.img).metadata()).height! + GAP;
  for (const device of ['desktop', 'phone'] as Device[]) for (const pose of DEVICE_POSES[device] as PoseName[]) {
    if (!p.poses[pose]) continue;
    const fb = framePath(raw, p.id, 'before', device, pose), fa = framePath(raw, p.id, 'after', device, pose);
    if (!existsSync(fb) || !existsSync(fa)) { missing.push(`${device}-${pose}`); continue; }
    const row = `${device}-${pose}`, b = readFileSync(fb), a = readFileSync(fa);
    const [one, two] = after === 1 ? [a, b] : [b, a];
    hashes[row] = [sha1(one), sha1(two)];
    const [pw, ph] = device === 'phone' ? [Math.round((560 * 390) / 844), 560] : [PANEL_W, PANEL_H];
    const x0 = device === 'phone' ? Math.round(W / 2 - pw - GAP / 2) : 0;
    tiles.push({ input: text(W, LABEL_H, ROW_LABEL[row] ?? row, 16), left: 0, top: y }); y += LABEL_H;
    for (const [k, img] of [one, two].entries()) {
      const left = x0 + k * (pw + GAP);
      tiles.push({ input: await sharp(img).resize(pw, ph, { fit: 'fill' }).removeAlpha().toBuffer(), left, top: y }, { input: badge(String(k + 1)), left: left + 8, top: y + 8 });
    }
    y += ph + GAP; rows.push(row);
  }
  let q = 82, jpg: Buffer;
  const sheet = await sharp({ create: { width: W, height: y, channels: 3, background: '#202020' } }).composite(tiles).png().toBuffer();
  for (;;) { jpg = await sharp(sheet).jpeg({ quality: q, mozjpeg: true }).toBuffer(); if (jpg.length <= 900_000 || q <= 55) break; q -= 7; }
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, `${nn}.jpg`), jpg);
  return { rows, key: { after, hashes }, ref, missing };
}

export function readJson<T>(f: string, fallback: T): T { return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) as T : fallback; }
