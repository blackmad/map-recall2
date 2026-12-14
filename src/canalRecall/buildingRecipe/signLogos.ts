/**
 * Custom brand logos for block-face shopfront signs (e.g. Pieter Cornelisz. Hooftstraat).
 *
 * Looks up a sign's text in `data/retail-ground/hooft-logos/index.json` (built from fetched official brand PNGs with
 * provenance in `provenance.json`). When a logo is available, `signage.ts` emits a single textured quad (`sign/logo`,
 * 2 triangles) sized to the logo's trimmed aspect ratio instead of stick-font lettering, and `streetChunks/gltf.ts`
 * packs the chunk's used logos onto ONE embedded transparent PNG atlas (zero WebGL2 array layers consumed; `cityLook`
 * preserves `material.map` / `transparent` materials untouched).
 */
const isNode = typeof process !== 'undefined' && !!process.versions?.node;
const nodeFs = isNode ? process.getBuiltinModule('node:fs') : undefined;
const nodePath = isNode ? process.getBuiltinModule('node:path') : undefined;

export interface SignLogoEntry {
  /** Relative path to the source PNG (from repo root). */
  file: string;
  /** Trimmed pixel width and height. */
  w: number;
  h: number;
  /** Trimmed aspect ratio (w / h). */
  aspect: number;
  /** When true, keep the logo's original colours instead of tinting to the sign's `textColour`. */
  keepColor?: boolean;
}

export const SIGN_LOGO_DIR = 'data/retail-ground/hooft-logos';

/** Normalise sign text to a brand slug ("TIFFANY & CO." -> "tiffany-and-co", "TOD'S" -> "tod-s"). */
export function signLogoSlug(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const cache = new Map<string, Record<string, SignLogoEntry>>();

export function clearSignLogoCache(): void { cache.clear(); }

export function loadSignLogoIndex(dir = SIGN_LOGO_DIR): Record<string, SignLogoEntry> {
  const hit = cache.get(dir);
  if (hit) return hit;
  if (!nodeFs || !nodePath) { cache.set(dir, {}); return {}; }
  const idxPath = nodePath.join(dir, 'index.json');
  const data = nodeFs.existsSync(idxPath) ? JSON.parse(nodeFs.readFileSync(idxPath, 'utf8')) as Record<string, SignLogoEntry> : {};
  cache.set(dir, data);
  return data;
}

const SIGN_LOGO_ALIASES: Readonly<Record<string, string>> = {
  'iwc-schaffhausen': 'iwc',
  'weekend-max-mara': 'weekend',
  'chopard-boutique': 'chopard',
  'hugo-boss': 'boss',
  'yves-saint-laurent': 'saint-laurent',
  'bulgari': 'bvlgari',
  'christian-dior': 'dior',
  'omega-sa': 'omega',
  'schaap-citroen': 'schaap-en-citroen',
};

export function signLogoFor(text: string, dir = SIGN_LOGO_DIR): (SignLogoEntry & { slug: string }) | null {
  const raw = signLogoSlug(text);
  const idx = loadSignLogoIndex(dir);
  const slug = idx[raw] ? raw : (SIGN_LOGO_ALIASES[raw] ?? raw);
  const entry = idx[slug];
  return entry ? { slug, ...entry } : null;
}

export interface SignLogoSpec {
  slug: string;
  colour: string;
  file: string;
  keepColor?: boolean;
}

export const signLogoKey = (slug: string, colour: string): string => `${slug}|${colour.toLowerCase()}`;

/**
 * Shelf-pack a chunk's unique `(slug, colour)` logos onto one transparent PNG atlas.
 * Each logo is trimmed, optionally tinted to `colour` (preserving alpha), resized to fit its area budget, and placed
 * with 4 px transparent padding so mipmaps never bleed between neighbours.
 * Returns the PNG bytes and glTF UV rects `[u0, v0, u1, v1]` (`v = 0` top, `v = 1` bottom).
 */
export async function buildSignLogoAtlas(
  items: readonly SignLogoSpec[],
  opts: { width?: number; pad?: number; targetArea?: number; maxHeight?: number; minHeight?: number } = {},
): Promise<{ png: Uint8Array; width: number; height: number; rects: Map<string, [number, number, number, number]> }> {
  const nodeMod = isNode ? process.getBuiltinModule('node:module') : undefined;
  if (!nodeMod) throw new Error('buildSignLogoAtlas requires Node');
  const sharp = nodeMod.createRequire(import.meta.url)('sharp') as typeof import('sharp').default;
  const W = opts.width ?? 512, PAD = opts.pad ?? 4, AREA = opts.targetArea ?? 16000;
  const MAX_H = opts.maxHeight ?? 128, MIN_H = opts.minHeight ?? 36;
  const uniq = new Map<string, SignLogoSpec>();
  for (const it of items) {
    const k = signLogoKey(it.slug, it.colour);
    if (!uniq.has(k)) uniq.set(k, it);
  }

  const prepared: Array<{ key: string; buf: Buffer; dw: number; dh: number }> = [];
  for (const [key, it] of uniq) {
    // Trim transparent margins, then tint alpha mask to `colour` unless `keepColor` is set.
    let trimmed = await sharp(it.file).ensureAlpha().trim({ threshold: 10 }).png().toBuffer();
    const meta = await sharp(trimmed).metadata();
    const sw = meta.width || 1, sh = meta.height || 1, aspect = sw / sh;
    let h = Math.max(MIN_H, Math.min(MAX_H, Math.sqrt(AREA / aspect)));
    let w = h * aspect;
    if (w > W - 2 * PAD) { w = W - 2 * PAD; h = Math.max(12, w / aspect); }
    const dw = Math.max(1, Math.round(w)), dh = Math.max(1, Math.round(h));

    let resized = await sharp(trimmed).resize(dw, dh, { fit: 'fill' }).png().toBuffer();
    if (!it.keepColor) {
      // Tint every opaque pixel to `it.colour` while keeping the original anti-aliased alpha channel.
      resized = await sharp(resized).ensureAlpha().composite([
        { input: { create: { width: dw, height: dh, channels: 4, background: it.colour } }, blend: 'in' },
      ]).png().toBuffer();
    }
    prepared.push({ key, buf: resized, dw, dh });
  }

  // Shelf-pack tallest-first.
  prepared.sort((a, b) => b.dh - a.dh || a.key.localeCompare(b.key));
  let x = 0, y = 0, rowH = 0;
  const placed: Array<{ key: string; buf: Buffer; x: number; y: number; w: number; h: number }> = [];
  for (const p of prepared) {
    const cw = p.dw + 2 * PAD, ch = p.dh + 2 * PAD;
    if (x + cw > W) { x = 0; y += rowH; rowH = 0; }
    placed.push({ key: p.key, buf: p.buf, x: x + PAD, y: y + PAD, w: p.dw, h: p.dh });
    x += cw;
    rowH = Math.max(rowH, ch);
  }
  const rawH = Math.max(16, y + rowH);
  // Round height up to a multiple of 4 (nice for GPU upload / compression).
  const H = Math.ceil(rawH / 4) * 4;

  const png = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(placed.map(p => ({ input: p.buf, left: p.x, top: p.y })))
    .png({ compressionLevel: 9, palette: false })
    .toBuffer();

  const rects = new Map<string, [number, number, number, number]>();
  for (const p of placed) {
    rects.set(p.key, [p.x / W, p.y / H, (p.x + p.w) / W, (p.y + p.h) / H]);
  }
  return { png: new Uint8Array(png), width: W, height: H, rects };
}
