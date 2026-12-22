/**
 * Street colour: how far the drawn walls are from the photographed ones, as one number (docs/street-colour.md).
 *
 *   node --import tsx scripts/look/street-colour/compare.ts <frames dir>[,<dir>...] [--vs <dir>,...] [--json out.json]
 *
 * Reads what `npm run house:frames` wrote: `prepared.json` (wall and pose), `<key>/photo.jpg` (the panorama cut to the
 * pose) and `<key>/game.png` (the final frame, light and all). The same upper wall is rectified out of both halves and
 * read by the same reader (readHalf: leaves, sky, glass and woodwork masked, then the largest colour cluster), so a bias
 * of the reader is in both. The photo first loses its camera's colour cast, read off the street's grey pixels.
 *
 * Two distances per house, OKLab:
 *   seen     the wall as the frame shows it against the wall as the photo shows it. Overcast and shade are in it.
 *   paint    each wall against the white woodwork in its own picture, so the light of either picture cancels: grey
 *            weather in the photo, a warmer sun in the game. This is the number to fit colours on, and the one that
 *            should hold still when only the light changes. Houses with no white trim in both halves are left out.
 * `family` is the share of houses whose colour family (red, brown, dark, buff, light paint, ...) agrees.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { frameFor, type FramePose, type WallQuad } from '../../house-frames/pose.ts';
import { rectifyFromFrame, type Rgb8 } from '../../house-frames/photo.ts';
import { dominantWallColour } from '../../../src/canalRecall/facade/dominantWallColour.ts';
import { rgbToLab } from '../../../src/canalRecall/look/brickTone.ts';
import { groundCast, type Gains } from '../../../src/canalRecall/look/panoWallReading.ts';
import { hexOf, wallFamilyOf } from '../../../src/canalRecall/look/wallFamilies.ts';

type Prepared = { key: string; pandId: string; street?: string; wall: WallQuad; pose: FramePose };
export type Lch = { L: number; C: number; h: number };
export type HalfReading = { seen: string; paint: string | null; trim: string | null; family: string };
export type Row = { key: string; pandId: string; street: string; photo: HalfReading; game: HalfReading };

const lin = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const rgbOfHex = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export function oklab(hex: string): [number, number, number] {
  const [r, g, b] = rgbOfHex(hex).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export const lch = (hex: string): Lch => { const [L, a, b] = oklab(hex); return { L, C: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }; };
export const distance = (a: string, b: string) => { const p = oklab(a), q = oklab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };

/** The upper wall only: over the shopfronts, cars and awnings, under the cornice. Row 0 of the rectified wall is its top. */
const UPPER_FROM_M = 3.6, UPPER_TO = 0.92;

/** Bounds on the exposure a wall's woodwork may imply; outside them the "white" is not white (a dark frame, a burnt patch). */
const EXPOSURE_BOUNDS: readonly [number, number] = [0.7, 4];
/** Linear luminance white woodwork is brought to (sRGB 219, the panoramas' sunlit white: wallFamilies.ts SUNLIT_WHITE_LUMA). */
const WHITE_Y = lin(219);
const lumY = (c: readonly number[]) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);

const unlin = (c: number) => 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
/**
 * A wall in white light: the gains, one per channel, that turn its own white woodwork into neutral sunlit white.
 * Brightness alone is not enough. A front in open shade is lit by the blue sky, which turned brown brick into grey-blue
 * readings; the street's asphalt, which the ground cast is read from, is lit differently from a wall.
 */
export function balanceOnTrim(wall: readonly number[], trim: readonly number[]): [number, number, number] {
  return [0, 1, 2].map(k => unlin(Math.min(1, lin(wall[k]) * WHITE_Y / Math.max(1e-4, lin(trim[k]))))) as [number, number, number];
}

/**
 * One half's wall. `gains` takes the camera's colour cast out (the photo's, off its street pixels; the game has none).
 * Leaves, sky, blue-reflecting glass and the woodwork are masked, then the largest coherent colour cluster is the wall
 * (facade/dominantWallColour.ts, the reader of the kit facts). A dark shaded wall is a wall: nothing is dropped for
 * being dark but near-black glass.
 */
function readHalf(img: Rgb8, p: Prepared, gains: Gains): HalfReading | null {
  const r = rectifyFromFrame(img, frameFor(p.pose), p.pose, p.wall, 30);
  const y0 = Math.floor(r.height * (1 - UPPER_TO)), y1 = Math.ceil(r.height * (1 - Math.min(0.6, UPPER_FROM_M / p.wall.heightM)));
  const width = r.width, height = y1 - y0, n = width * height;
  const data = new Uint8Array(n * 3), mask = new Uint8Array(n), light: [number, number][] = [];
  const Ls = new Float32Array(n).fill(-1), Cs = new Float32Array(n);
  let usable = 0;
  for (let i = 0; i < n; i++) {
    const s = y0 * width + i;
    if (!r.valid[s]) continue;
    const raw = [r.rgb[s * 3], r.rgb[s * 3 + 1], r.rgb[s * 3 + 2]];
    if (raw[1] > raw[0] + 6 && raw[1] > raw[2] + 3) continue; // leaves
    const c = raw.map((v, k) => Math.min(255, v * gains[k]));
    for (let k = 0; k < 3; k++) data[i * 3 + k] = c[k];
    const [L, a, b] = rgbToLab(c);
    Ls[i] = L; Cs[i] = Math.hypot(a, b);
    if (Cs[i] < 16 && Math.max(...raw) < 252) light.push([L, i]);
    if (L < 8 || b < -5) continue; // black glass; sky, or glass showing it
    mask[i] = 1; usable++;
  }
  if (usable < 400) return null;
  const all = Array.from(Ls).filter(v => v >= 0).sort((a, b) => a - b), mid = all[all.length >> 1];
  // The woodwork: the lightest near-neutral pixels, clearly lighter than the middle of the wall.
  light.sort((a, b) => b[0] - a[0]);
  const top = light.slice(Math.floor(light.length * 0.005), Math.max(40, Math.floor(all.length * 0.04))).filter(([L]) => L > mid + 14 && L > 40);
  let trim: number[] | null = null;
  if (top.length >= 40) {
    trim = [0, 1, 2].map(k => median(top.map(([, i]) => data[i * 3 + k])));
    const cut = rgbToLab(trim)[0] - 8;
    for (let i = 0; i < n; i++) if (Ls[i] > cut && Cs[i] < 16) mask[i] = 0;
  }
  const wall = dominantWallColour({ data, width, height, channels: 3 }, mask);
  if (!wall || wall.fraction < 0.2) return null;
  const g = trim ? WHITE_Y / Math.max(1e-4, lumY(trim)) : NaN;
  const paint = g >= EXPOSURE_BOUNDS[0] && g <= EXPOSURE_BOUNDS[1] ? hexOf(balanceOnTrim(wall.rgb, trim!)) : null;
  return { seen: hexOf(wall.rgb), paint, trim: trim ? hexOf(trim) : null, family: wallFamilyOf(rgbOfHex(paint ?? hexOf(wall.rgb))) };
}

/** Candidates whose photo shows something else than the wall (`hidden` in candidates.json, each looked at by eye). */
const HIDDEN = new Map((JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'candidates.json'), 'utf8')) as { key: string; hidden?: string }[])
  .flatMap(c => c.hidden ? [[c.key, c.hidden] as const] : []));

const load = async (file: string): Promise<Rgb8 | null> => {
  if (!fs.existsSync(file)) return null;
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength) };
};

export async function readDirs(dirs: string[]): Promise<{ rows: Row[]; unread: string[] }> {
  const rows: Row[] = [], unread: string[] = [];
  for (const dir of dirs) {
    const prepared = (JSON.parse(fs.readFileSync(path.join(dir, 'prepared.json'), 'utf8')) as { prepared: Prepared[] }).prepared;
    for (const p of prepared) {
      if (HIDDEN.has(p.key)) { unread.push(`${p.key}: ${HIDDEN.get(p.key)}`); continue; }
      const photo = await load(path.join(dir, p.key, 'photo.jpg')), game = await load(path.join(dir, p.key, 'game.png'));
      if (!photo || !game) { unread.push(`${p.key}: no ${photo ? 'game frame' : 'photo'}`); continue; }
      const a = readHalf(photo, p, groundCast(photo.data, photo.width, photo.height, 3, [0.55, 0.75]) ?? [1, 1, 1]), b = readHalf(game, p, [1, 1, 1]);
      if (!a || !b) { unread.push(`${p.key}: no wall in the ${a ? 'game' : 'photo'}`); continue; }
      rows.push({ key: p.key, pandId: p.pandId, street: p.street ?? '', photo: a, game: b });
    }
  }
  return { rows, unread };
}

export type Summary = { houses: number; seen: number; paint: number; paintHouses: number; family: number; dL: number; chroma: number; dHue: number; seenDL: number; seenChroma: number };
export function summarise(rows: Row[]): Summary {
  const both = rows.filter(r => r.photo.paint && r.game.paint), dh = (a: number, b: number) => ((a - b + 540) % 360) - 180;
  return {
    houses: rows.length, seen: median(rows.map(r => distance(r.photo.seen, r.game.seen))),
    paint: median(both.map(r => distance(r.photo.paint!, r.game.paint!))), paintHouses: both.length,
    family: rows.filter(r => r.photo.family === r.game.family).length / Math.max(1, rows.length),
    dL: median(both.map(r => lch(r.game.paint!).L - lch(r.photo.paint!).L)),
    chroma: median(both.map(r => lch(r.game.paint!).C / Math.max(0.005, lch(r.photo.paint!).C))),
    // Hue means nothing on a near-grey wall.
    dHue: median(both.filter(r => lch(r.photo.paint!).C > 0.02 && lch(r.game.paint!).C > 0.02).map(r => dh(lch(r.game.paint!).h, lch(r.photo.paint!).h))),
    seenDL: median(rows.map(r => lch(r.game.seen).L - lch(r.photo.seen).L)),
    seenChroma: median(rows.map(r => lch(r.game.seen).C / Math.max(0.005, lch(r.photo.seen).C))),
  };
}
const line = (name: string, s: Summary) => `${name.padEnd(9)} houses ${s.houses} | paint distance ${(s.paint * 100).toFixed(1)} (${s.paintHouses}) | seen distance ${(s.seen * 100).toFixed(1)} | family agrees ${(s.family * 100).toFixed(0)} % | paint: lightness ${s.dL >= 0 ? '+' : ''}${(s.dL * 100).toFixed(1)}, chroma x${s.chroma.toFixed(2)}, hue ${s.dHue >= 0 ? '+' : ''}${s.dHue.toFixed(0)} deg | seen: lightness ${s.seenDL >= 0 ? '+' : ''}${(s.seenDL * 100).toFixed(1)}, chroma x${s.seenChroma.toFixed(2)}`;

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const opt = (k: string) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const dirs = process.argv[2]?.split(',');
  if (!dirs?.length || dirs[0].startsWith('--')) { console.error('usage: compare.ts <frames dir>[,...] [--vs <dir>,...] [--json out.json]'); process.exit(2); }
  const now = await readDirs(dirs);
  console.log('house                 photo seen  game seen   photo paint game paint  distance  families (photo / game)');
  for (const r of [...now.rows].sort((a, b) => a.key.localeCompare(b.key))) console.log(`${r.key.padEnd(20)}  ${r.photo.seen}     ${r.game.seen}     ${r.photo.paint ?? '-      '}     ${r.game.paint ?? '-      '}     ${(distance(r.photo.paint && r.game.paint ? r.photo.paint : r.photo.seen, r.photo.paint && r.game.paint ? r.game.paint : r.game.seen) * 100).toFixed(1).padStart(5)}     ${r.photo.family} / ${r.game.family}`);
  if (now.unread.length) console.log(`not read (${now.unread.length}): ${now.unread.join('; ')}`);
  const vs = opt('vs');
  if (vs) {
    const before = await readDirs(vs.split(',')), keys = new Set(now.rows.map(r => r.key));
    const shared = before.rows.filter(r => keys.has(r.key)), sk = new Set(shared.map(r => r.key));
    console.log(line('before', summarise(shared))); console.log(line('now', summarise(now.rows.filter(r => sk.has(r.key)))));
  } else console.log(line('now', summarise(now.rows)));
  if (opt('json')) fs.writeFileSync(opt('json')!, JSON.stringify({ summary: summarise(now.rows), rows: now.rows, unread: now.unread }, null, 1));
}
