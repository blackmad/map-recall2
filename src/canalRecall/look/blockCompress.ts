// Block-compressed copies of the painted texture arrays (lane lively-light 2026-12-22): a BC7 and a BC4 encoder for the
// browser's own canvas-painted cells, so the GPU holds a quarter of the colour bytes and half of the mask bytes.
//
// The cells are painted at run time (bayTextures.ts and friends), so no offline tool can compress them; this runs in a
// worker (atlasCompressWorker.ts). Two BC7 modes are enough for drawn cells:
//   mode 6: one line through RGBA, 16 steps: flat and smooth blocks, and every block with a constant accent;
//   mode 5: colour and alpha apart, 4 steps each: blocks where the accent (kept in alpha, maskPacking.ts) has its own edge.
// The encoder takes whichever is nearer. Formats: EXT_texture_compression_bptc / _rgtc (every desktop GPU of the last
// decade; phones have neither and keep the plain arrays).

const W4 = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64];
const W2 = [0, 21, 43, 64];

/** Writes little-endian bit fields into one 16-byte block. */
class Bits {
  private at = 0;
  private off = 0;
  constructor(private readonly out: Uint8Array) {}
  start(off: number): void { this.off = off; this.at = 0; this.out.fill(0, off, off + 16); }
  put(value: number, bits: number): void {
    for (let i = 0; i < bits; i++, this.at++) if (value >> i & 1) this.out[this.off + (this.at >> 3)] |= 1 << (this.at & 7);
  }
}

const px = new Float64Array(64), mean = new Float64Array(4), axis = new Float64Array(4), next = new Float64Array(4);
const lo = new Float64Array(4), hi = new Float64Array(4);
const clamp = (v: number, max: number) => v < 0 ? 0 : v > max ? max : v;

/** The block's principal line over the first `n` channels, as two float endpoints in `lo` and `hi`. */
function fitLine(n: number): void {
  for (let c = 0; c < n; c++) { let s = 0; for (let i = 0; i < 16; i++) s += px[i * 4 + c]; mean[c] = s / 16; axis[c] = 0; }
  // Start the power iteration from the texel furthest from the mean: never orthogonal to the spread.
  let far = 0, best = -1;
  for (let i = 0; i < 16; i++) { let d = 0; for (let c = 0; c < n; c++) d += (px[i * 4 + c] - mean[c]) ** 2; if (d > best) { best = d; far = i; } }
  if (best < 0.25) { for (let c = 0; c < n; c++) lo[c] = hi[c] = mean[c]; return; }
  for (let c = 0; c < n; c++) axis[c] = px[far * 4 + c] - mean[c];
  for (let k = 0; k < 4; k++) {
    next.fill(0);
    for (let i = 0; i < 16; i++) { let d = 0; for (let c = 0; c < n; c++) d += (px[i * 4 + c] - mean[c]) * axis[c]; for (let c = 0; c < n; c++) next[c] += d * (px[i * 4 + c] - mean[c]); }
    let len = 0; for (let c = 0; c < n; c++) len += next[c] * next[c];
    len = Math.sqrt(len) || 1; for (let c = 0; c < n; c++) axis[c] = next[c] / len;
  }
  let a = Infinity, b = -Infinity;
  for (let i = 0; i < 16; i++) { let d = 0; for (let c = 0; c < n; c++) d += (px[i * 4 + c] - mean[c]) * axis[c]; if (d < a) a = d; if (d > b) b = d; }
  for (let c = 0; c < n; c++) { lo[c] = clamp(mean[c] + axis[c] * a, 255); hi[c] = clamp(mean[c] + axis[c] * b, 255); }
}

/** Least squares: the endpoints that suit the chosen steps, into `lo`/`hi`. */
function refit(n: number, index: Uint8Array, weights: readonly number[]): void {
  let aa = 0, ab = 0, bb = 0;
  for (let i = 0; i < 16; i++) { const w = weights[index[i]] / 64; aa += (1 - w) * (1 - w); ab += w * (1 - w); bb += w * w; }
  const det = aa * bb - ab * ab;
  if (Math.abs(det) < 1e-6) return;
  for (let c = 0; c < n; c++) {
    let x = 0, y = 0;
    for (let i = 0; i < 16; i++) { const w = weights[index[i]] / 64, v = px[i * 4 + c]; x += (1 - w) * v; y += w * v; }
    lo[c] = clamp((bb * x - ab * y) / det, 255); hi[c] = clamp((aa * y - ab * x) / det, 255);
  }
}

/** Nearest step of each texel between two 8-bit endpoints over channels [from, from + n); returns the squared error. */
function pick(e0: Uint8Array, e1: Uint8Array, from: number, n: number, weights: readonly number[], index: Uint8Array): number {
  const steps = weights.length, last = from + n;
  let len = 0; for (let c = from; c < last; c++) len += (e1[c] - e0[c]) ** 2;
  let total = 0;
  for (let i = 0; i < 16; i++) {
    let guess = 0;
    if (len > 0) { let d = 0; for (let c = from; c < last; c++) d += (px[i * 4 + c] - e0[c]) * (e1[c] - e0[c]); guess = clamp(Math.round(d / len * (steps - 1)), steps - 1); }
    let best = Infinity, at = 0;
    for (let k = Math.max(0, guess - 1); k <= Math.min(steps - 1, guess + 1); k++) {
      const w = weights[k]; let e = 0;
      for (let c = from; c < last; c++) { const v = ((64 - w) * e0[c] + w * e1[c] + 32) >> 6; e += (v - px[i * 4 + c]) ** 2; }
      if (e < best) { best = e; at = k; }
    }
    index[i] = at; total += best;
  }
  return total;
}

const a0 = new Uint8Array(4), a1 = new Uint8Array(4), b0 = new Uint8Array(4), b1 = new Uint8Array(4), keep0 = new Uint8Array(4), keep1 = new Uint8Array(4);
const idx = new Uint8Array(16), keepIdx = new Uint8Array(16), cIdx = new Uint8Array(16), aIdx = new Uint8Array(16);

/** Mode 6 endpoint: 7 bits a channel plus one shared low bit, whichever low bit is nearer. */
function quantise6(from: Float64Array, to: Uint8Array): void {
  let best = Infinity, low = 0;
  for (let p = 0; p < 2; p++) { let e = 0; for (let c = 0; c < 4; c++) { const v = clamp(Math.round((from[c] - p) / 2), 127) * 2 + p; e += (v - from[c]) ** 2; } if (e < best) { best = e; low = p; } }
  for (let c = 0; c < 4; c++) to[c] = clamp(Math.round((from[c] - low) / 2), 127) * 2 + low;
}
const quantise7 = (v: number) => { const q = clamp(Math.round(v * 127 / 255), 127); return q << 1 | q >> 6; };

function encodeBc7Block(bits: Bits, out: number): void {
  fitLine(4);
  quantise6(lo, a0); quantise6(hi, a1);
  let error6 = pick(a0, a1, 0, 4, W4, idx);
  keep0.set(a0); keep1.set(a1); keepIdx.set(idx);
  if (error6 > 16) {
    refit(4, idx, W4); quantise6(lo, a0); quantise6(hi, a1);
    const e = pick(a0, a1, 0, 4, W4, idx);
    if (e < error6) { error6 = e; keep0.set(a0); keep1.set(a1); keepIdx.set(idx); }
  }
  let aMin = 255, aMax = 0;
  for (let i = 0; i < 16; i++) { const a = px[i * 4 + 3]; if (a < aMin) aMin = a; if (a > aMax) aMax = a; }
  if (error6 > 64 && aMax - aMin > 2) {
    fitLine(3);
    let error5 = Infinity;
    for (let k = 0; k < 2; k++) {
      for (let c = 0; c < 3; c++) { b0[c] = quantise7(lo[c]); b1[c] = quantise7(hi[c]); }
      const e = pick(b0, b1, 0, 3, W2, cIdx);
      if (e >= error5) break;
      error5 = e; a0.set(b0); a1.set(b1); idx.set(cIdx);
      refit(3, cIdx, W2);
    }
    a0[3] = aMin; a1[3] = aMax;
    error5 += pick(a0, a1, 3, 1, W2, aIdx);
    if (error5 < error6) {
      // The first texel's top step bit is implied 0: swap the ends where it is not.
      if (idx[0] > 1) { for (let c = 0; c < 3; c++) { const t = a0[c]; a0[c] = a1[c]; a1[c] = t; } for (let i = 0; i < 16; i++) idx[i] = 3 - idx[i]; }
      if (aIdx[0] > 1) { const t = a0[3]; a0[3] = a1[3]; a1[3] = t; for (let i = 0; i < 16; i++) aIdx[i] = 3 - aIdx[i]; }
      bits.start(out); bits.put(32, 6); bits.put(0, 2);
      for (let c = 0; c < 3; c++) { bits.put(a0[c] >> 1, 7); bits.put(a1[c] >> 1, 7); }
      bits.put(a0[3], 8); bits.put(a1[3], 8);
      for (let i = 0; i < 16; i++) bits.put(idx[i], i ? 2 : 1);
      for (let i = 0; i < 16; i++) bits.put(aIdx[i], i ? 2 : 1);
      return;
    }
  }
  if (keepIdx[0] > 7) { a0.set(keep1); a1.set(keep0); for (let i = 0; i < 16; i++) keepIdx[i] = 15 - keepIdx[i]; } else { a0.set(keep0); a1.set(keep1); }
  bits.start(out); bits.put(64, 7);
  for (let c = 0; c < 4; c++) { bits.put(a0[c] >> 1, 7); bits.put(a1[c] >> 1, 7); }
  bits.put(a0[0] & 1, 1); bits.put(a1[0] & 1, 1);
  for (let i = 0; i < 16; i++) bits.put(keepIdx[i], i ? 4 : 3);
}

/** Bytes of one `size`² layer in 4 x 4 blocks. */
export const blockLayerBytes = (size: number, blockBytes: 8 | 16): number => Math.ceil(size / 4) ** 2 * blockBytes;

/** BC7 of one RGBA layer at `offset` in `src`, into `out` at `outOffset`. Below 4 px the edge texels repeat (wrap). */
export function encodeBc7(src: Uint8Array, offset: number, size: number, out: Uint8Array, outOffset: number): void {
  const bits = new Bits(out);
  let at = outOffset;
  for (let y = 0; y < size; y += 4) for (let x = 0; x < size; x += 4, at += 16) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const s = offset + (((y + j) % size) * size + (x + i) % size) * 4, d = (j * 4 + i) * 4;
      px[d] = src[s]; px[d + 1] = src[s + 1]; px[d + 2] = src[s + 2]; px[d + 3] = src[s + 3];
    }
    encodeBc7Block(bits, at);
  }
}

/** BC4 of one single-channel layer. */
export function encodeBc4(src: Uint8Array, offset: number, size: number, out: Uint8Array, outOffset: number): void {
  let at = outOffset;
  const v = new Uint8Array(16);
  for (let y = 0; y < size; y += 4) for (let x = 0; x < size; x += 4, at += 8) {
    let min = 255, max = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const t = v[j * 4 + i] = src[offset + ((y + j) % size) * size + (x + i) % size]; if (t < min) min = t; if (t > max) max = t; }
    out.fill(0, at, at + 8);
    out[at] = max; out[at + 1] = min;
    if (max === min) continue;
    for (let i = 0; i < 16; i++) {
      // Eight steps from max to min; code 0 is max, 1 is min, 2..7 run between.
      const step = Math.round((max - v[i]) / (max - min) * 7), code = step === 0 ? 0 : step === 7 ? 1 : step + 1;
      for (let b = 0; b < 3; b++) if (code >> b & 1) { const p = i * 3 + b; out[at + 2 + (p >> 3)] |= 1 << (p & 7); }
    }
  }
}

/** GL's box mip of one layer (`channels` interleaved bytes). */
export function halve(src: Uint8Array, offset: number, size: number, channels: number): Uint8Array {
  const h = size >> 1, out = new Uint8Array(h * h * channels);
  for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let c = 0; c < channels; c++) {
    const p = offset + (y * 2 * size + x * 2) * channels + c;
    out[(y * h + x) * channels + c] = (src[p] + src[p + channels] + src[p + size * channels] + src[p + (size + 1) * channels] + 2) >> 2;
  }
  return out;
}

export interface CompressedLevel { data: Uint8Array; width: number; height: number }

/** Every mip level of a painted array (`depth` layers of `size`²), compressed; each level holds all layers in order. */
export function compressArray(src: Uint8Array, size: number, depth: number, channels: 4 | 1): CompressedLevel[] {
  const encode = channels === 4 ? encodeBc7 : encodeBc4, block = channels === 4 ? 16 : 8;
  const levels: CompressedLevel[] = [];
  for (let s = size; s >= 1; s >>= 1) levels.push({ data: new Uint8Array(blockLayerBytes(s, block) * depth), width: s, height: s });
  for (let z = 0; z < depth; z++) {
    let from = src, offset = z * size * size * channels;
    levels.forEach((level, l) => {
      if (l) { from = halve(from, offset, level.width * 2, channels); offset = 0; }
      encode(from, offset, level.width, level.data, z * blockLayerBytes(level.width, block));
    });
  }
  return levels;
}

export const compressedBytes = (levels: readonly CompressedLevel[]): number => levels.reduce((n, l) => n + l.data.byteLength, 0);

/** One BC7 block of the two modes written here back to 16 RGBA texels (tests, and the likeness check). */
export function decodeBc7Block(src: Uint8Array, offset: number): Uint8Array {
  let at = 0;
  const get = (bits: number) => { let v = 0; for (let i = 0; i < bits; i++, at++) v |= (src[offset + (at >> 3)] >> (at & 7) & 1) << i; return v; };
  const out = new Uint8Array(64), e = [new Uint8Array(4), new Uint8Array(4)];
  const mix = (c: number, w: number) => ((64 - w) * e[0][c] + w * e[1][c] + 32) >> 6;
  if (src[offset] & 127 && (src[offset] & 127) === 64) {
    get(7);
    for (let c = 0; c < 4; c++) for (const p of e) p[c] = get(7) << 1;
    for (const p of e) { const low = get(1); for (let c = 0; c < 4; c++) p[c] |= low; }
    for (let i = 0; i < 16; i++) { const w = W4[get(i ? 4 : 3)]; for (let c = 0; c < 4; c++) out[i * 4 + c] = mix(c, w); }
  } else if ((src[offset] & 63) === 32) {
    get(8);
    for (let c = 0; c < 3; c++) for (const p of e) { const v = get(7); p[c] = v << 1 | v >> 6; }
    for (const p of e) p[3] = get(8);
    for (let i = 0; i < 16; i++) { const w = W2[get(i ? 2 : 1)]; for (let c = 0; c < 3; c++) out[i * 4 + c] = mix(c, w); }
    for (let i = 0; i < 16; i++) out[i * 4 + 3] = mix(3, W2[get(i ? 2 : 1)]);
  } else throw new Error('decodeBc7Block: only modes 5 and 6');
  return out;
}
