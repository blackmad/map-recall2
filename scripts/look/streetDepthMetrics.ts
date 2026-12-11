/**
 * Street-depth metrics (lane depth-poses, 2026-12-11; plan Step 0): numbers for "does the frame have the photo's tonal
 * pattern", over facade pixels only, from a frame and its facade mask. Pure (no I/O): raw 8-bit RGB in, numbers out; the
 * file-reading CLI is scripts/look/street-depth-run.ts.
 *
 *   luma           Rec. 709 weights on the sRGB values, 0-255 (as tests/e2e/mood-shots.spec.ts)
 *   darkest5       mean luma of the darkest 5 % of facade pixels (dark holes and creases)
 *   p5             the luma at the 5th percentile of facade pixels
 *   spread         local luma spread: the standard deviation of luma inside each 32 px tile (facade pixels only,
 *                  tiles with at least half their pixels on the facade), median over those tiles
 *   meanFacade     mean luma over facade pixels
 *   meanFrame      mean luma over the whole frame
 *
 * The mask (facadeMask) is the pixels that change when the streamed buildings are hidden. On a photograph it is the
 * game's mask laid over the panorama cut, which is approximate: parallax, a different eye height and trees
 * in front of walls move the true facade edges by tens of pixels.
 */
export type Rgb = { width: number; height: number; data: Uint8Array | Uint8ClampedArray; channels?: 3 | 4 };

export const TILE_PX = 32;
export const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function px(img: Rgb): number { return img.channels === 4 ? 4 : 3; }

/** Luma plane of an image, one float per pixel. */
export function lumaPlane(img: Rgb): Float32Array {
  const n = img.width * img.height, c = px(img), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = luma(img.data[i * c], img.data[i * c + 1], img.data[i * c + 2]);
  return out;
}

/** 1 where the two frames differ by more than `threshold` (sum of |dR|+|dG|+|dB|), else 0. mood-shots uses 18. */
export function facadeMask(withBuildings: Rgb, bare: Rgb, threshold = 18): Uint8Array {
  if (withBuildings.width !== bare.width || withBuildings.height !== bare.height) throw new Error('facadeMask: the two frames differ in size');
  const n = withBuildings.width * withBuildings.height, a = px(withBuildings), b = px(bare), m = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const d = Math.abs(withBuildings.data[i * a] - bare.data[i * b]) + Math.abs(withBuildings.data[i * a + 1] - bare.data[i * b + 1]) + Math.abs(withBuildings.data[i * a + 2] - bare.data[i * b + 2]);
    m[i] = d > threshold ? 1 : 0;
  }
  return m;
}

/** Mask cleanup: drop isolated specks and pinholes (3 x 3 majority, `rounds` times). */
export function tidyMask(mask: Uint8Array, width: number, height: number, rounds = 1): Uint8Array {
  let cur = mask;
  for (let r = 0; r < rounds; r++) {
    const next = new Uint8Array(cur.length);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      let s = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < width && yy < height) s += cur[yy * width + xx];
      }
      next[y * width + x] = s >= 5 ? 1 : 0;
    }
    cur = next;
  }
  return cur;
}

export type DepthMetrics = { facadePixels: number; facadeShare: number; darkest5: number; p5: number; spread: number; spreadTiles: number; meanFacade: number; meanFrame: number };

export const median = (v: number[]): number => { if (!v.length) return NaN; const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

export function depthMetrics(img: Rgb, mask: Uint8Array, tile = TILE_PX): DepthMetrics {
  const { width, height } = img, y = lumaPlane(img);
  if (mask.length !== width * height) throw new Error(`depthMetrics: mask is ${mask.length} px, frame is ${width * height}`);
  let n = 0, sum = 0, frameSum = 0;
  const hist = new Uint32Array(256);
  for (let i = 0; i < y.length; i++) {
    frameSum += y[i];
    if (mask[i]) { n++; sum += y[i]; hist[Math.min(255, Math.round(y[i]))]++; }
  }
  // Darkest 5 %: walk the histogram from black.
  let darkest5 = NaN, p5 = NaN;
  if (n) {
    const want = Math.max(1, Math.round(n * 0.05));
    let taken = 0, acc = 0;
    for (let v = 0; v < 256 && taken < want; v++) {
      const k = Math.min(hist[v], want - taken);
      if (k && Number.isNaN(p5) && taken + k >= want) p5 = v;
      acc += k * v; taken += k;
    }
    darkest5 = acc / want;
    if (Number.isNaN(p5)) p5 = 255;
  }
  const sds: number[] = [];
  for (let ty = 0; ty + tile <= height; ty += tile) for (let tx = 0; tx + tile <= width; tx += tile) {
    let c = 0, s = 0, s2 = 0;
    for (let yy = ty; yy < ty + tile; yy++) for (let xx = tx; xx < tx + tile; xx++) {
      const i = yy * width + xx;
      if (!mask[i]) continue;
      c++; s += y[i]; s2 += y[i] * y[i];
    }
    if (c * 2 < tile * tile) continue;
    sds.push(Math.sqrt(Math.max(0, s2 / c - (s / c) ** 2)));
  }
  return { facadePixels: n, facadeShare: n / mask.length, darkest5, p5, spread: median(sds), spreadTiles: sds.length, meanFacade: n ? sum / n : NaN, meanFrame: frameSum / y.length };
}

export type Region = 'road' | 'leftRow' | 'rightRow' | 'other';
/**
 * Which part of the street a pixel is in: facade-mask pixels left or right of the frame centre are the left and right
 * rows; non-mask pixels below the horizon are the road (pavement, cobbles, cars, bikes, trees at street level);
 * everything else (sky, treetops) is 'other'. `horizonY` is the horizon's row (a level camera at the frame centre; the
 * first-person camera looks 5 deg down, which lifts the horizon above the centre).
 */
export function regionOf(x: number, y: number, width: number, mask: Uint8Array, horizonY: number): Region {
  if (mask[y * width + x]) return x < width / 2 ? 'leftRow' : 'rightRow';
  return y > horizonY ? 'road' : 'other';
}

export type MoveReport = { moved: number; movedShare: number; threshold: number; regions: Record<Region, { pixels: number; moved: number; movedShare: number; shareOfFrame: number }> };

/** Share of pixels whose luma differs by more than `threshold` between two frames of one size, and where they are. */
export function pixelMove(a: Rgb, b: Rgb, mask: Uint8Array, horizonY: number, threshold = 6): MoveReport {
  if (a.width !== b.width || a.height !== b.height) throw new Error('pixelMove: the two frames differ in size');
  const ya = lumaPlane(a), yb = lumaPlane(b), w = a.width, h = a.height;
  const regions: MoveReport['regions'] = { road: { pixels: 0, moved: 0, movedShare: 0, shareOfFrame: 0 }, leftRow: { pixels: 0, moved: 0, movedShare: 0, shareOfFrame: 0 }, rightRow: { pixels: 0, moved: 0, movedShare: 0, shareOfFrame: 0 }, other: { pixels: 0, moved: 0, movedShare: 0, shareOfFrame: 0 } };
  let moved = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, r = regions[regionOf(x, y, w, mask, horizonY)];
    r.pixels++;
    if (Math.abs(ya[i] - yb[i]) > threshold) { r.moved++; moved++; }
  }
  for (const r of Object.values(regions)) { r.movedShare = r.pixels ? r.moved / r.pixels : 0; r.shareOfFrame = r.moved / (w * h); }
  return { moved, movedShare: moved / (w * h), threshold, regions };
}

/** Row of the horizon for a camera `lookDownDeg` below level with vertical field `vfovDeg`, in a frame `height` px tall. */
export function horizonRow(height: number, vfovDeg: number, lookDownDeg: number): number {
  const f = (height / 2) / Math.tan(vfovDeg * Math.PI / 360);
  return height / 2 - f * Math.tan(lookDownDeg * Math.PI / 180);
}
