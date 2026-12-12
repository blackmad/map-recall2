/**
 * Measured wall colour of block-face returns (lane return-ground round 54, `returns.wall`). For each cut folder that
 * return-ground-panos.ts wrote (pano.json: the panorama, the return's middle, span and facing), the return wall and the
 * pand's street front are rectified out of the same panorama (sampled straight from the equirectangular image, 25 px/m,
 * the ground line at the bottom) and read with the face fronts' strip method (blockFace/stripPalette.ts
 * measureStripPalette: body band 4.4 m .. eaves - 1 m; glass, accent and wall pixels; accent share >= 0.45 is a painted
 * or rendered wall; `frame` is the light-trim white the fronts record as `palette.whitePoint`). Foliage (measureFacade
 * isLeaf), pixels behind the camera and pixels seen at a grazing angle (over RETURN_WALL_MAX_OBLIQUE_DEG off the wall's
 * normal) are left out.
 *
 * The colour is a sunlit patch, not the whole body: the body is cut into 1 m tiles; tiles that are mostly the wall's
 * class (wall, or accent on a render) and have enough usable pixels are candidates, and the patch drops those darker than
 * RETURN_WALL_SHADOW of the median tile (shadow from a neighbour, a tree or a balcony). Its median is the reading (the
 * fronts' body median without the shadowed tiles); the tiles (metres along the wall, metres over the ground) are its receipt. The front is read the same way,
 * so a return can be compared with its own front under one exposure (`vsFront`).
 *
 * Round 54b: the statement's colour is the `street` reading, not the patch. In game the sunlit patch drew 40-50 luma
 * over the photo at the riders' poses (Hudsonhof 124 against 71, Marnix 127 against 92, the same panoramas). The
 * patch sits high on the wall (4.4 m to the eaves), and a panorama sees the upper wall lighter than the storeys at eye
 * height: Hudsonhof 81 at 1-4.4 m, 113 at 12-20 m. Lit-tile selection adds to that. `street` is the median of every
 * wall-class pixel from RETURN_WALL_STREET_BAND_M[0] to [1], the storeys a rider sees, with no tile or shadow
 * selection (the fronts' strip median, at eye level). When the same panorama shows the pand's measured front as brick,
 * `anchorToFront` carries the return into that front's exposure, so return and front draw alike
 * (`front.street` against the stated front).
 *
 *   node --import tsx scripts/block-face/return-wall-colour.ts <cut dir> [<cut dir> ...]
 *
 * `render` is the same patch read as a light render (isRenderPixel), for a return the reader sees rendered.
 *
 * Writes `<cut dir>/wall.png` (the rectified return, patch outlined), `render.png` (the render patch), `front.png` and
 * `wall.json`.
 */
import '../house-frames/env.ts';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import { directionToPixel } from '../../src/canalRecall/facade/rectify.ts';
import { listPanosNear } from '../panoramas/pick.ts';
import { gridConvergenceDeg, PANO_EYE_HEIGHT_M, rdToLocal, toPanoDirection } from '../house-frames/pose.ts';
import { loadEquirect, type Rgb8 } from '../house-frames/photo.ts';
import { classifyPixel, measureStripPalette } from '../../src/canalRecall/blockFace/stripPalette.ts';
import { isLeaf } from '../../src/canalRecall/buildingRecipe/measureFacade.ts';
import { toHex, type Rgb } from '../../src/canalRecall/blockFace/wallColour.ts';

/** Rectified px per metre, the body band's foot (m, a ground storey's top) and the tile edge (m). */
export const RETURN_WALL_PPM = 25, RETURN_WALL_BODY_FROM_M = 4.4, RETURN_WALL_TILE_M = 1;
/** A tile joins the patch when this share of its usable pixels is the wall's class, and it has this many. */
export const RETURN_WALL_TILE_SHARE = 0.7, RETURN_WALL_TILE_MIN_PX = 200;
/** A tile darker than this share of the median tile luma is in shadow (a neighbour, a tree, a balcony) and left out. */
export const RETURN_WALL_SHADOW = 0.85;
/** The street reading's band (m over the ground): the storeys at a rider's eye level. */
export const RETURN_WALL_STREET_BAND_M: readonly [number, number] = [1, 8];
/** A street reading needs this many wall pixels. */
export const RETURN_WALL_STREET_MIN_PX = 1000;
/** A wall point seen more obliquely than this (deg off the wall's normal) is not read. */
export const RETURN_WALL_MAX_OBLIQUE_DEG = 70;

type Rd = { x: number; y: number };
const luma = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const srgb = (c: number) => Math.max(0, Math.min(255, Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055))));
const hexRgb = (h: string): Rgb => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as Rgb;
const linLuma = (c: Rgb) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);

/**
 * A return reading carried into its front's exposure: the return's colour scaled in linear light by the stated front's
 * luminance over the same front's reading in the same photograph. Hue and saturation are the return's own.
 */
export function anchorToFront(returnHex: string, frontInPhotoHex: string, frontStatedHex: string): string {
  const k = linLuma(hexRgb(frontStatedHex)) / linLuma(hexRgb(frontInPhotoHex));
  return toHex(hexRgb(returnHex).map(v => srgb(lin(v) * k)) as Rgb);
}

/** The median of the wall-class pixels between RETURN_WALL_STREET_BAND_M (no tiles, no shadow cut); null when too few. */
export function streetReading(r: { rgb: Uint8Array; width: number; height: number }, band: readonly [number, number] = RETURN_WALL_STREET_BAND_M): { colour: string; luma: number; pixels: number } | null {
  const px: Rgb[] = [];
  for (let y = Math.max(0, Math.round(r.height - band[1] * RETURN_WALL_PPM)); y < Math.min(r.height, Math.round(r.height - band[0] * RETURN_WALL_PPM)); y++) for (let x = 0; x < r.width; x++) {
    const o = (y * r.width + x) * 3, p: Rgb = [r.rgb[o], r.rgb[o + 1], r.rgb[o + 2]];
    if (classifyPixel(p) === 'wall') px.push(p);
  }
  if (px.length < RETURN_WALL_STREET_MIN_PX) return null;
  const c = [0, 1, 2].map(k => median(px.map(p => p[k]))) as Rgb;
  return { colour: toHex(c), luma: +luma(c).toFixed(1), pixels: px.length };
}

export interface WallPatchReading {
  /** The whole body's strip palette (the fronts' method). */
  body: { wall: string | null; frame: string | null; stucco: boolean; shares: { wall: number; accent: number; glass: number } };
  /** The sunlit patch: tiles [s0, s1, y0, y1] (m), its median colour and luma; null when no tile qualifies. */
  patch: { tiles: [number, number, number, number][]; colour: string; luma: number; pixels: number; clipped?: number } | null;
  /** Usable (seen, leaf-free) share of the body band. */
  usable: number;
}

/** The wall a..b (RD) up to `heightM`, rectified out of the equirect seen from `cam` (lng, lat): RGB with void grey where unread. */
export function rectify(img: Rgb8, cam: [number, number], a: Rd, b: Rd, heightM: number) {
  const len = Math.hypot(b.x - a.x, b.y - a.y), width = Math.max(1, Math.round(len * RETURN_WALL_PPM)), height = Math.max(1, Math.round(heightM * RETURN_WALL_PPM));
  const conv = gridConvergenceDeg(cam), rgb = new Uint8Array(width * height * 3).fill(128);
  const pa = rdToLocal(a, cam), pb = rdToLocal(b, cam), ux = (pb[0] - pa[0]) / len, uy = (pb[1] - pa[1]) / len;
  let leaves = 0;
  for (let i = 0; i < width; i++) {
    const s = (i + 0.5) / RETURN_WALL_PPM, x = pa[0] + ux * s, y = pa[1] + uy * s;
    // The angle between the wall's normal (either side) and the ray to the camera, in plan.
    const cos = Math.abs(-uy * -x + ux * -y) / (Math.hypot(x, y) || 1);
    if (Math.acos(Math.min(1, cos)) * 180 / Math.PI > RETURN_WALL_MAX_OBLIQUE_DEG) continue;
    for (let j = 0; j < height; j++) {
      const z = heightM - (j + 0.5) / RETURN_WALL_PPM - PANO_EYE_HEIGHT_M;
      const [u, v] = directionToPixel(toPanoDirection([x, y, z], conv), img, 'centre');
      const px = Math.min(img.width - 1, Math.max(0, Math.floor(u))), py = Math.min(img.height - 1, Math.max(0, Math.floor(v))), o = (py * img.width + px) * 3, q = (j * width + i) * 3;
      const r = img.data[o], g = img.data[o + 1], bb = img.data[o + 2];
      if (isLeaf(r, g, bb)) { leaves++; continue; }
      rgb[q] = r; rgb[q + 1] = g; rgb[q + 2] = bb;
    }
  }
  return { rgb, width, height, leaves };
}

/**
 * A light render as the strip classifier misses it: a white or cream render under a blue sky photographs blue-grey and
 * classifyPixel calls it glass, and a sunlit white render clips (classifyPixel: void). A render pixel is light and
 * near-neutral (HSL L from 0.55, S under 0.25), any hue, clipped white included.
 */
export const isRenderPixel = (p: Rgb) => { const mx = Math.max(...p) / 255, mn = Math.min(...p) / 255, l = (mx + mn) / 2, s = mx === mn ? 0 : (mx - mn) / (l > 0.5 ? 2 - mx - mn : mx + mn); return l >= 0.55 && s < 0.25; };

/** The fronts' strip palette of a rectified wall plus its sunlit patch; `render`: the patch read as a light render. */
function readWall(r: { rgb: Uint8Array; width: number; height: number }, spanM: number, eavesM: number, render = false): WallPatchReading & { tiles: [number, number, number, number][] } {
  const body = measureStripPalette({ rgb: r.rgb, width: r.width, height: r.height, x0: 0, x1: r.width, pixelsPerMetre: RETURN_WALL_PPM, eavesM, bodyFromM: RETURN_WALL_BODY_FROM_M });
  const want = body.stucco ? 'accent' : 'wall';
  const isWall = (p: Rgb, c: string) => render ? isRenderPixel(p) : c === want;
  const rowOf = (m: number) => Math.max(0, Math.min(r.height, Math.round(r.height - m * RETURN_WALL_PPM)));
  const tiles: { t: [number, number, number, number]; px: Rgb[]; l: number }[] = [];
  let bodyPx = 0, usablePx = 0;
  for (let y0 = RETURN_WALL_BODY_FROM_M; y0 + RETURN_WALL_TILE_M <= eavesM - 1 + 1e-6; y0 += RETURN_WALL_TILE_M) for (let s0 = 0; s0 + RETURN_WALL_TILE_M <= spanM + 1e-6; s0 += RETURN_WALL_TILE_M) {
    const px: Rgb[] = []; let n = 0;
    for (let y = rowOf(y0 + RETURN_WALL_TILE_M); y < rowOf(y0); y++) for (let x = Math.round(s0 * RETURN_WALL_PPM); x < Math.min(r.width, Math.round((s0 + RETURN_WALL_TILE_M) * RETURN_WALL_PPM)); x++) {
      const o = (y * r.width + x) * 3, p: Rgb = [r.rgb[o], r.rgb[o + 1], r.rgb[o + 2]], c = classifyPixel(p);
      bodyPx++;
      // The unread grey is void either way; a render reading keeps the clipped white classifyPixel also calls void.
      if (render ? p[0] === 128 && p[1] === 128 && p[2] === 128 : c === 'void') continue;
      n++; usablePx++;
      if (isWall(p, c)) px.push(p);
    }
    if (n >= RETURN_WALL_TILE_MIN_PX && px.length / n >= RETURN_WALL_TILE_SHARE) tiles.push({ t: [s0, s0 + RETURN_WALL_TILE_M, y0, y0 + RETURN_WALL_TILE_M], px, l: median(px.map(luma)) });
  }
  const cut = tiles.length ? RETURN_WALL_SHADOW * median(tiles.map(t => t.l)) : 0, lit = tiles.filter(t => t.l >= cut), all = lit.flatMap(t => t.px);
  // A sunlit render clips: when most of the patch clipped (channels at 250 or more) the render is whiter than the camera
  // reads and its colour is the clipped median; otherwise the median of the unclipped pixels. `clipped` gives the share.
  const unclipped = render ? all.filter(p => Math.max(...p) < 250) : all, from = unclipped.length >= 50 && unclipped.length >= all.length / 2 ? unclipped : all;
  const colour: Rgb | null = from.length >= 50 ? [0, 1, 2].map(c => median(from.map(p => p[c]))) as Rgb : null;
  const ts = lit.map(t => t.t.map(v => +v.toFixed(1)) as [number, number, number, number]);
  return {
    body: { wall: body.wall, frame: body.frame, stucco: body.stucco, shares: body.shares },
    patch: colour ? { tiles: ts, colour: toHex(colour), luma: +luma(colour).toFixed(1), pixels: all.length, ...(render ? { clipped: +(1 - unclipped.length / all.length).toFixed(3) } : {}) } : null,
    usable: bodyPx ? +(usablePx / bodyPx).toFixed(3) : 0, tiles: ts,
  };
}

async function writeWall(file: string, r: { rgb: Uint8Array; width: number; height: number }, tiles: [number, number, number, number][]) {
  const out = Buffer.from(r.rgb), rowOf = (m: number) => Math.max(0, Math.min(r.height - 1, Math.round(r.height - m * RETURN_WALL_PPM)));
  const put = (x: number, y: number) => { if (x < 0 || y < 0 || x >= r.width || y >= r.height) return; const o = (y * r.width + x) * 3; out[o] = 255; out[o + 1] = 230; out[o + 2] = 0; };
  for (const t of tiles) {
    const xa = Math.round(t[0] * RETURN_WALL_PPM), xb = Math.round(t[1] * RETURN_WALL_PPM) - 1, ya = rowOf(t[3]), yb = rowOf(t[2]) - 1;
    for (let x = xa; x <= xb; x++) { put(x, ya); put(x, yb); }
    for (let y = ya; y <= yb; y++) { put(xa, y); put(xb, y); }
  }
  await sharp(out, { raw: { width: r.width, height: r.height, channels: 3 } }).png().toFile(file);
}

const main = process.argv[1]?.endsWith('return-wall-colour.ts');
for (const dir of main ? process.argv.slice(2) : []) {
  const note = JSON.parse(fs.readFileSync(path.join(dir, 'pano.json'), 'utf8'));
  const facts = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', note.face, 'pands', note.pandId, 'facts.json'), 'utf8'));
  // The taller of the front's eaves and the 70 % roof height: a front's eaves can be a low shop annex.
  const eavesM = Math.max(facts.fronts?.[0]?.eavesM ?? 0, facts.heights?.dak70pM ?? 0) || 14;
  const rec = (await listPanosNear(note.panoLngLat, 3)).find(p => p.pano_id === note.panoId);
  const img = rec ? await loadEquirect(rec, 'full') : null;
  if (!img) { console.warn(`${dir}: panorama ${note.panoId} not loaded`); continue; }
  // The return: its middle +- half the span along the wall (the wall faces facesDeg; along is perpendicular to it).
  const mid = lngLatToRd(note.midLngLat), f = note.facesDeg * Math.PI / 180, half = note.spanM / 2, al = { x: -Math.cos(f), y: Math.sin(f) };
  const ret = rectify(img, note.panoLngLat, { x: mid.x - al.x * half, y: mid.y - al.y * half }, { x: mid.x + al.x * half, y: mid.y + al.y * half }, eavesM);
  const rw = readWall(ret, note.spanM, eavesM), rr = readWall(ret, note.spanM, eavesM, true);
  await writeWall(path.join(dir, 'wall.png'), ret, rw.tiles);
  await writeWall(path.join(dir, 'render.png'), ret, rr.tiles);
  // The pand's (first) street front, in the same panorama.
  const fr = facts.fronts?.[0], ends = fr?.endpointsRD as [number, number][] | undefined;
  let front: (WallPatchReading & { street?: string; streetReading?: ReturnType<typeof streetReading> }) | null = null;
  if (ends) {
    const fa = { x: ends[0][0], y: ends[0][1] }, fb = { x: ends[1][0], y: ends[1][1] }, fw = rectify(img, note.panoLngLat, fa, fb, fr.eavesM ?? eavesM);
    const fread = readWall(fw, Math.hypot(fb.x - fa.x, fb.y - fa.y), fr.eavesM ?? eavesM);
    await writeWall(path.join(dir, 'front.png'), fw, fread.tiles);
    front = { body: fread.body, patch: fread.patch, usable: fread.usable, street: fr.street, streetReading: streetReading(fw) };
  }
  const reading = { pano: note.panoId, capturedAt: String(note.timestamp).slice(0, 10), street: note.street, facesDeg: note.facesDeg, spanM: note.spanM, eavesM: +eavesM.toFixed(2),
    body: rw.body, patch: rw.patch, usable: rw.usable, render: rr.patch, streetReading: streetReading(ret), front };
  fs.writeFileSync(path.join(dir, 'wall.json'), JSON.stringify(reading, null, 1));
  console.log(path.basename(dir), JSON.stringify({ patch: rw.patch?.colour ?? null, tiles: rw.tiles.length, frame: rw.body.frame, stucco: rw.body.stucco, usable: rw.usable, front: front?.patch?.colour ?? null, frontFrame: front?.body.frame ?? null, frontUsable: front?.usable ?? null }));
}
