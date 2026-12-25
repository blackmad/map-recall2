/**
 * Packs a scanned surface (Poly Haven, CC0) into the small file the game ships (src/canalRecall/look/scannedSurfaces.ts).
 *
 *   npx tsx scripts/look/build-scanned-surfaces.ts <folder with the downloaded 1k PNGs>
 *
 * Input per surface: `<id>_diff.png`, `<id>_nor_gl.png`, `<id>_ao.png` (https://polyhaven.com/a/<id>, 1k PNG).
 * Output: one greyscale WebP of four square tiles, top to bottom: tone, normal x, normal y, warmth. Greyscale tiles
 * rather than channels, because a lossy WebP halves the chroma resolution and a normal map lives in its chroma.
 *
 * Clean and bright, not grimy (David, 2026-12-22): the scan's own colour is not used at all (the game's palette owns
 * the hue), stains wider than a brick are divided out, and dark outliers are held to `floor`.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { SCANNED_SURFACES, SCAN_TONE_ONE, SCAN_WARMTH_GAIN, type ScannedSurfaceId } from '../../src/canalRecall/look/scannedSurfaces.ts';

/** Tone contrast kept, the darkest tone allowed (a joint) and how much of the scan's occlusion goes into the tone. */
const PREP: Record<ScannedSurfaceId, { contrast: number; floor: number; ao: number; mix?: { joint: number; tone: number; warmth: number } }> = {
  // Van Houweningenstraat in the city panorama of 2024: hardly a joint to see, and no two bricks the same tone. The scan
  // has it the other way round, so its joints go nearly flat and every brick (`mix`) gets a tone and a warmth of its own.
  klinker: { contrast: 0.5, floor: 0.94, ao: 0, mix: { joint: 0.86, tone: 0.09, warmth: 0.05 } },
  klinkerRun: { contrast: 0.5, floor: 0.94, ao: 0, mix: { joint: 0.95, tone: 0.09, warmth: 0.05 } },
  brick: { contrast: 0.7, floor: 0.72, ao: 0.25 },
};

const from = process.argv[2], only = process.argv[3];
if (!from) throw new Error('usage: build-scanned-surfaces.ts <folder> [surface]');

async function planes(file: string, px: number, channels: number): Promise<Float32Array> {
  const { data, info } = await sharp(file).removeAlpha().toColourspace(channels === 1 ? 'b-w' : 'srgb').resize(px, px, { kernel: 'lanczos3' }).raw({ depth: 'uchar' }).toBuffer({ resolveWithObject: true });
  const out = new Float32Array(px * px * channels);
  for (let i = 0; i < px * px; i++) for (let c = 0; c < channels; c++) out[i * channels + c] = data[i * info.channels + Math.min(c, info.channels - 1)];
  return out;
}

/** A wrapping box blur, twice (the tile has no edge). */
function blur(src: Float32Array, px: number, r: number): Float32Array {
  let a = src;
  for (let pass = 0; pass < 4; pass++) {
    const b = new Float32Array(a.length), step = pass % 2 ? px : 1, line = pass % 2 ? 1 : px;
    for (let l = 0; l < px; l++) {
      let sum = 0; for (let k = -r; k <= r; k++) sum += a[l * line + ((k + px) % px) * step];
      for (let i = 0; i < px; i++) { b[l * line + i * step] = sum / (2 * r + 1); sum += a[l * line + ((i + r + 1) % px) * step] - a[l * line + ((i - r + px) % px) * step]; }
    }
    a = b;
  }
  return a;
}

/**
 * A random number (-1..1) for every brick, 0 on the joints: the texels lighter than `joint` times their surroundings,
 * gathered into bricks across the tile's edges. The seed is fixed, so a rebuild gives the same street.
 */
function perBrick(level: Float32Array, px: number, joint: number): { value: Float32Array; bricks: number } {
  const value = new Float32Array(px * px), seen = new Uint8Array(px * px);
  let seed = 41, bricks = 0;
  for (let start = 0; start < px * px; start++) {
    if (seen[start] || level[start] < joint) continue;
    const brick = [start]; seen[start] = 1;
    for (let k = 0; k < brick.length; k++) {
      const x = brick[k] % px, y = (brick[k] - x) / px;
      for (const n of [y * px + (x + 1) % px, y * px + (x + px - 1) % px, ((y + 1) % px) * px + x, ((y + px - 1) % px) * px + x]) if (!seen[n] && level[n] >= joint) { seen[n] = 1; brick.push(n); }
    }
    if (brick.length < px * px / 5000) continue;
    seed = (seed * 16807) % 2147483647; bricks++;
    const v = seed / 1073741823.5 - 1; for (const i of brick) value[i] = v;
  }
  return { value, bricks };
}

for (const [id, s] of Object.entries(SCANNED_SURFACES) as [ScannedSurfaceId, (typeof SCANNED_SURFACES)[ScannedSurfaceId]][]) {
  if (only && only !== id) continue;
  const n = s.px, prep = PREP[id], file = (m: string) => path.join(from, `${s.source}_${m}.png`);
  const [diff, nor, ao] = await Promise.all([planes(file('diff'), n, 3), planes(file('nor_gl'), n, 3), planes(file('ao'), n, 1)]);
  const lum = new Float32Array(n * n), warm = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) { const [r, g, b] = [diff[i * 3], diff[i * 3 + 1], diff[i * 3 + 2]]; lum[i] = Math.max(1, 0.299 * r + 0.587 * g + 0.114 * b); warm[i] = (r - b) / lum[i]; }
  // Stains: whatever varies over more than about two bricks.
  const wide = blur(lum, n, Math.round(n * s.brickM * 1.5 / s.metres)), warmWide = blur(warm, n, Math.round(n * s.brickM * 1.5 / s.metres));
  const tone = lum.map((v, i) => (1 + (v / wide[i] - 1) * prep.contrast) * (1 - prep.ao + prep.ao * ao[i] / 255));
  const each = prep.mix && perBrick(blur(lum, n, 1).map((v, i) => v / wide[i]), n, prep.mix.joint);
  // The floor lifts the joints first, so that it cannot flatten the bricks that are meant to be darker.
  const level = tone.reduce((a, v) => a + v, 0) / tone.length;
  for (let i = 0; i < n * n; i++) tone[i] = Math.max(prep.floor * level, tone[i]);
  if (each) { console.log(`${id}: ${each.bricks} bricks`); for (let i = 0; i < n * n; i++) tone[i] *= 1 + each.value[i] * prep.mix!.tone; }
  // A scan taken a little askew leans everywhere the same way, which would dim or light the whole wall: centre it.
  const lean = [0, 1].map(c => { let v = 0; for (let i = 0; i < n * n; i++) v += nor[i * 3 + c]; return 128 - v / (n * n); });
  const mean = tone.reduce((a, v) => a + v, 0) / tone.length;
  const out = Buffer.alloc(n * n * 4), byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  for (let i = 0; i < n * n; i++) {
    out[i] = byte(tone[i] / mean * SCAN_TONE_ONE);
    out[n * n + i] = byte(nor[i * 3] + lean[0]); out[n * n * 2 + i] = byte(nor[i * 3 + 1] + lean[1]);
    out[n * n * 3 + i] = byte(128 + ((warm[i] - warmWide[i]) * (each && !each.value[i] ? 0.4 : 1) + (each ? each.value[i] * prep.mix!.warmth : 0)) / SCAN_WARMTH_GAIN * 128);
  }
  const to = path.join('public/canal-drive', s.file);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  await sharp(out, { raw: { width: n, height: n * 4, channels: 1 } }).webp({ quality: 72, effort: 6 }).toFile(to);
  console.log(`${id}: ${to} ${Math.round(fs.statSync(to).size / 1024)} KB`);
}
fs.writeFileSync('public/canal-drive/materials/polyhaven/manifest.json', JSON.stringify({
  licence: 'CC0 1.0', library: 'https://polyhaven.com/textures', script: 'scripts/look/build-scanned-surfaces.ts',
  surfaces: Object.fromEntries(Object.entries(SCANNED_SURFACES).map(([id, s]) => [id, { source: `https://polyhaven.com/a/${s.source}`, file: path.basename(s.file), metres: s.metres }])),
}, null, 2) + '\n');
