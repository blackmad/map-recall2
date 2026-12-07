/**
 * Zero-dependency RGBA PNG overview renderer for all Amsterdam BAG pand footprints,
 * coloured by winning gametime render mode (light & dark palettes).
 *
 * Used by `scripts/coverage/build-coverage.ts` so `coverage.html` can show every
 * building in Amsterdam at city-wide zoom in ~100 KB before streaming vector z14
 * tiles when zoomed in.
 */
import zlib from 'node:zlib';
import type { PandRecord } from '../../src/canalRecall/coverage/coverage';
import { RENDER_MODE_BY_ID, type RenderModeId } from '../../src/canalRecall/coverage/footprints';

export type OverviewMeta = {
  /** Projected mercator bounds matching page.ts `merc()`: [minX, minY, maxX, maxY]. */
  bbox: [number, number, number, number];
  width: number;
  height: number;
};

const merc = ([lng, lat]: [number, number]): [number, number] => [
  lng,
  (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI,
];

function parseHex(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Priority order when multiple pands land on the same overview pixel:
// draw generic first, then described, then kits/models on top so covered buildings never vanish under generic neighbours.
const DRAW_ORDER: readonly RenderModeId[] = [
  'generic',
  'houseRecipe',
  'described',
  'landmarkKit',
  'buildingType',
  'ordinaryGlb',
  'largeRecipe',
  'chunk',
  'bespoke',
];

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tag = Buffer.from(type, 'ascii');
  const body = Buffer.concat([tag, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

export function encodePngRgba(width: number, height: number, rgba: Uint8Array): Buffer {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: None
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderOne(
  pands: readonly PandRecord[],
  modeOf: (id: string) => RenderModeId,
  meta: OverviewMeta,
  dark: boolean,
): Buffer {
  const { width, height, bbox: [minX, minY, maxX, maxY] } = meta;
  const rgba = new Uint8Array(width * height * 4);
  const sx = (width - 1) / (maxX - minX);
  const sy = (height - 1) / (maxY - minY);

  const byMode = new Map<RenderModeId, PandRecord[]>();
  for (const m of DRAW_ORDER) byMode.set(m, []);
  for (const p of pands) {
    const m = modeOf(p.id);
    byMode.get(m)?.push(p);
  }

  const paint = (px: number, py: number, r: number, g: number, b: number, a: number) => {
    if (px < 0 || px >= width || py < 0 || py >= height) return;
    const o = (py * width + px) * 4;
    rgba[o] = r;
    rgba[o + 1] = g;
    rgba[o + 2] = b;
    rgba[o + 3] = a;
  };

  for (const mode of DRAW_ORDER) {
    const spec = RENDER_MODE_BY_ID[mode];
    const [r, g, b] = parseHex(dark ? spec.colorDark : spec.colorLight);
    const alpha = mode === 'generic' ? (dark ? 185 : 210) : 255;
    const pad = mode === 'bespoke' || mode === 'chunk' || mode === 'largeRecipe' || mode === 'ordinaryGlb' ? 1 : 0;
    for (const p of byMode.get(mode) ?? []) {
      if (p.ring.length >= 3) {
        // Stamp the ring's pixel bounding box (capped at small roofs, else scanline/bbox fill).
        let x0 = width, x1 = -1, y0 = height, y1 = -1;
        for (const pt of p.ring) {
          const [mx, my] = merc(pt);
          const px = Math.round((mx - minX) * sx);
          const py = Math.round((maxY - my) * sy);
          if (px < x0) x0 = px;
          if (px > x1) x1 = px;
          if (py < y0) y0 = py;
          if (py > y1) y1 = py;
        }
        x0 = Math.max(0, x0 - pad);
        x1 = Math.min(width - 1, x1 + pad);
        y0 = Math.max(0, y0 - pad);
        y1 = Math.min(height - 1, y1 + pad);
        for (let py = y0; py <= y1; py++) {
          for (let px = x0; px <= x1; px++) paint(px, py, r, g, b, alpha);
        }
      } else {
        const [mx, my] = merc(p.centroid);
        const px = Math.round((mx - minX) * sx);
        const py = Math.round((maxY - my) * sy);
        for (let dy = -pad; dy <= pad; dy++) {
          for (let dx = -pad; dx <= pad; dx++) paint(px + dx, py + dy, r, g, b, alpha);
        }
      }
    }
  }
  return encodePngRgba(width, height, rgba);
}

export function buildFootprintOverviews(
  buurtPolygons: readonly ([number, number][][])[],
  pands: readonly PandRecord[],
  modeOf: (id: string) => RenderModeId,
  width = 1400,
): { meta: OverviewMeta; light: Buffer; dark: Buffer } {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const poly of buurtPolygons) {
    for (const pt of poly[0] ?? []) {
      const [mx, my] = merc(pt);
      if (mx < minX) minX = mx;
      if (mx > maxX) maxX = mx;
      if (my < minY) minY = my;
      if (my > maxY) maxY = my;
    }
  }
  const height = Math.max(400, Math.round((width * (maxY - minY)) / Math.max(1e-9, maxX - minX)));
  const meta: OverviewMeta = { bbox: [minX, minY, maxX, maxY], width, height };
  return {
    meta,
    light: renderOne(pands, modeOf, meta, false),
    dark: renderOne(pands, modeOf, meta, true),
  };
}
