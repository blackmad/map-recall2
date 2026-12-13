import { createCanvas } from '@napi-rs/canvas';
import sharp from 'sharp';
import * as T from 'three';

/**
 * Crisp alpha-cutout sticker/label lettering for custom landmark GLBs.
 *
 * Replaces 5x7 pixel-dot boxes (which alias into dot matrices at ride distance)
 * with one textured quad per glyph sampling a shared font atlas.
 */

export const SIGN_ATLAS_SIZE = 512;
export const SIGN_GRID_COLS = 11;
export const SIGN_GRID_ROWS = 10;

// 100-slot grid: uppercase, digits, common punctuation, lowercase, and Dutch/French accents.
export const SIGN_CHARS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'-.:/!?()+," +
  'abcdefghijklmnopqrstuvwxyz' +
  'ÀÁÂÄÅÈÉÊËÌÍÎÏÒÓÔÖÙÚÛÜÇÑ' +
  'éëïöü';

export interface GlyphMetric {
  col: number;
  row: number;
  /** Advance width as a fraction of the glyph height (1.0 = 7 * pixel). */
  advance: number;
  /** Left/right UV bounds inside the atlas [0..1]. */
  u0: number;
  u1: number;
  /** Top/bottom UV bounds inside the atlas [0..1] (glTF: v=0 is top of image). */
  v0: number;
  v1: number;
  /** Quad width as a fraction of the glyph height. */
  quadW: number;
}

export interface SignFontAtlas {
  png: Buffer;
  metrics: ReadonlyMap<string, GlyphMetric>;
  spaceAdvance: number;
}

let cachedAtlasPromise: Promise<SignFontAtlas> | null = null;

/** Build (and cache) the shared white-on-transparent font atlas PNG + glyph metrics. */
export function getSignFontAtlas(): Promise<SignFontAtlas> {
  if (!cachedAtlasPromise) cachedAtlasPromise = buildSignFontAtlas();
  return cachedAtlasPromise;
}

export async function buildSignFontAtlas(): Promise<SignFontAtlas> {
  const size = SIGN_ATLAS_SIZE;
  const cols = SIGN_GRID_COLS;
  const rows = SIGN_GRID_ROWS;
  const cellW = size / cols;
  const cellH = size / rows;

  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const fontPx = Math.round(cellH * 0.66);
  ctx.font = `700 ${fontPx}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const baselineY = cellH * 0.78;
  const metrics = new Map<string, GlyphMetric>();
  const chars = [...SIGN_CHARS];
  if (chars.length > cols * rows) {
    throw new Error(`SIGN_CHARS (${chars.length}) exceeds ${cols * rows} atlas cells`);
  }

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = (col + 0.5) * cellW;
    const cy = row * cellH + baselineY;
    ctx.fillText(ch, cx, cy);

    const measured = ctx.measureText(ch);
    const advPx = Math.max(measured.width, fontPx * 0.28);
    // Keep a small side padding in the quad so mipmaps never clip glyph edges.
    const padPx = Math.max(2, cellW * 0.06);
    const quadPx = Math.min(cellW - 2, advPx + padPx * 2);
    const u0 = (col * cellW + (cellW - quadPx) / 2) / size;
    const u1 = (col * cellW + (cellW + quadPx) / 2) / size;
    const v0 = (row * cellH + 1) / size;
    const v1 = ((row + 1) * cellH - 1) / size;

    metrics.set(ch, {
      col,
      row,
      advance: advPx / fontPx,
      u0,
      u1,
      v0,
      v1,
      quadW: quadPx / fontPx,
    });
  }

  // Ensure RGB is pure white everywhere (even where alpha is 0) so bilinear
  // filtering and mipmaps never bleed black fringes around glyph edges.
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 255;
    d[i + 1] = 255;
    d[i + 2] = 255;
  }

  const png = await sharp(Buffer.from(d), {
    raw: { width: size, height: size, channels: 4 },
  })
    .png({ compressionLevel: 9, palette: true })
    .toBuffer();

  return { png, metrics, spaceAdvance: 0.34 };
}

function resolveGlyph(ch: string, metrics: ReadonlyMap<string, GlyphMetric>): GlyphMetric | null {
  if (ch === ' ') return null;
  const direct = metrics.get(ch);
  if (direct) return direct;
  const upper = metrics.get(ch.toUpperCase());
  if (upper) return upper;
  const base = ch.normalize('NFD')[0];
  return metrics.get(base) ?? metrics.get(base.toUpperCase()) ?? null;
}

/**
 * Build a BufferGeometry of textured sticker quads for `text`.
 *
 * Matches `build-manual-landmarks.ts` `sign()` placement convention:
 * - centred horizontally at (x, z)
 * - baseline/foot at y, glyph height = 7 * pixel (clamped so total width <= maxWidth)
 * - rotated by `angle` radians around +Y (0 = facing +Z), offset `normalOffset` m outward
 */
export function buildSignLabelGeometry(
  atlas: SignFontAtlas,
  text: string,
  x: number,
  y: number,
  z: number,
  pixel: number,
  maxWidth = Infinity,
  angle = 0,
  normalOffset = 0.04,
): T.BufferGeometry | null {
  if (!Number.isFinite(pixel) || pixel <= 0 || !(maxWidth > 0)) {
    throw new Error('Invalid sign dimensions');
  }
  const chars = [...text];
  const tracking = 0.06;
  let unitsW = 0;
  const resolved: (GlyphMetric | null)[] = [];
  for (let i = 0; i < chars.length; i++) {
    const g = resolveGlyph(chars[i], atlas.metrics);
    resolved.push(g);
    unitsW += (g ? g.advance : atlas.spaceAdvance) + (i + 1 < chars.length ? tracking : 0);
  }
  if (unitsW <= 0) return null;

  const nominalH = 7 * pixel;
  const nominalW = unitsW * nominalH;
  const scale = nominalW > maxWidth ? maxWidth / nominalW : 1;
  const h = nominalH * scale;

  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  // Outward normal: tangent (ca, 0, -sa) x up (0, 1, 0) = (sa, 0, ca)
  const nx = sa;
  const nz = ca;
  const ox = x + nx * normalOffset;
  const oz = z + nz * normalOffset;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  let cursor = -(unitsW * h) / 2;
  const y0 = y - h * 0.12;
  const y1 = y0 + h * 1.15;

  for (let i = 0; i < chars.length; i++) {
    const g = resolved[i];
    if (!g) {
      cursor += (atlas.spaceAdvance + tracking) * h;
      continue;
    }
    const adv = g.advance * h;
    const qw = g.quadW * h;
    const tMid = cursor + adv / 2;
    const t0 = tMid - qw / 2;
    const t1 = tMid + qw / 2;

    const p0x = ox + t0 * ca, p0z = oz - t0 * sa;
    const p1x = ox + t1 * ca, p1z = oz - t1 * sa;

    // Counter-clockwise facing (nx, 0, nz): (p0,y0) -> (p1,y0) -> (p1,y1), (p0,y0) -> (p1,y1) -> (p0,y1)
    positions.push(
      p0x, y0, p0z,
      p1x, y0, p1z,
      p1x, y1, p1z,
      p0x, y0, p0z,
      p1x, y1, p1z,
      p0x, y1, p0z,
    );
    for (let k = 0; k < 6; k++) normals.push(nx, 0, nz);
    uvs.push(
      g.u0, g.v1,
      g.u1, g.v1,
      g.u1, g.v0,
      g.u0, g.v1,
      g.u1, g.v0,
      g.u0, g.v0,
    );

    cursor += (g.advance + tracking) * h;
  }

  if (positions.length === 0) return null;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
