/**
 * Stall-to-facade clearance report and orthophoto overlay (lane tenkatemarkt-20261211).
 *
 *   node --import tsx scripts/markets/facade-clearance.ts                       # published lines
 *   node --import tsx scripts/markets/facade-clearance.ts --lines artifacts/markets/staging/market-lines.json
 *   node --import tsx scripts/markets/facade-clearance.ts --ortho 2025_orthoHR  # also artifacts/markets/ortho/<id>-<layer>.jpg
 *
 * Per market: every stall's whole footprint (canvas or parasol front edge to the back of the crates, facades.ts
 * stallReach) against BGT pand outlines (PDOK, CC0). The overlay draws the outlines (red), the stalls (yellow; orange
 * under FACADE_CLEAR_M) on the PDOK orthophoto (CC BY 4.0), so the placed rows sit beside the real ones of that
 * flight (the aerials are flown on weekdays around noon: Ten Kate, the Cuyp and the Dapperstraat trade then).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { STAND_PARTS } from '../../src/canalRecall/markets/stallKit.ts';
import { placeAll, type LngLat, type MarketLinesFile } from '../../src/canalRecall/markets/placer.ts';
import { FACADE_CLEAR_M, facadeClearances, facadesNear, stallReach } from '../../src/canalRecall/markets/facades.ts';
import { MARKETS, bgtPand } from './build-lines.ts';

const sharp = createRequire(import.meta.url)('sharp');
const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const LINES = arg('lines') ?? path.join(ROOT, 'scripts/data/markets/market-lines.json');
const ORTHO = arg('ortho');
const UA = 'map-recall2 market lines (+https://github.com/blackmad/map-recall2)';
const RAD = Math.PI / 180;

/** The orthophoto over `bbox` at `px` pixels a metre, fetched in tiles of at most TILE px (the WMS refuses big images). */
async function ortho(layer: string, bbox: number[], px: number): Promise<{ buf: Buffer; w: number; h: number }> {
  const [w, s, e, n] = bbox, kx = 111320 * Math.cos(((s + n) / 2) * RAD), W = Math.round((e - w) * kx * px), H = Math.round((n - s) * 110540 * px);
  const file = path.join(ROOT, '.cache/markets/ortho', `${layer}-${bbox.map(v => v.toFixed(5)).join('_')}-${px.toFixed(2)}.jpg`);
  if (!fs.existsSync(file)) {
    const TILE = 1600, tiles: { input: Buffer; left: number; top: number }[] = [];
    for (let y0 = 0; y0 < H; y0 += TILE) for (let x0 = 0; x0 < W; x0 += TILE) {
      const tw = Math.min(TILE, W - x0), th = Math.min(TILE, H - y0);
      const tb = [w + (e - w) * x0 / W, n - (n - s) * (y0 + th) / H, w + (e - w) * (x0 + tw) / W, n - (n - s) * y0 / H];
      const url = `https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${layer}&STYLES=&CRS=EPSG:4326&BBOX=${tb[1]},${tb[0]},${tb[3]},${tb[2]}&WIDTH=${tw}&HEIGHT=${th}&FORMAT=image/jpeg`;
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) throw Error(`${r.status} ${url}: ${(await r.text()).slice(0, 200)}`);
      tiles.push({ input: Buffer.from(await r.arrayBuffer()), left: x0, top: y0 });
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await sharp({ create: { width: W, height: H, channels: 3, background: '#000' } }).composite(tiles).jpeg({ quality: 90 }).toFile(file);
  }
  return { buf: fs.readFileSync(file), w: W, h: H };
}

async function main(): Promise<void> {
  const file = JSON.parse(fs.readFileSync(LINES, 'utf8')) as MarketLinesFile, report: Record<string, unknown> = {};
  for (const m of file.markets) {
    const cfg = MARKETS.find(c => c.id === m.id); if (!cfg) continue;
    const rings = await bgtPand(cfg.id, cfg.bbox), { instances } = placeAll({ ...file, markets: [m] });
    const pts = m.sides.flatMap(s => s.kerb), box = [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))] as [number, number, number, number];
    const near = facadesNear(rings, box), hits = facadeClearances(instances, near).sort((a, b) => a.distM - b.distM);
    const d = hits.map(h => h.distM), q = (f: number) => d.length ? d[Math.min(d.length - 1, Math.floor(d.length * f))] : null;
    report[m.id] = { stalls: hits.length, under: hits.filter(h => h.distM < FACADE_CLEAR_M).length, min: q(0), p10: q(0.1), median: q(0.5), worst: hits.slice(0, 5) };
    if (ORTHO) {
      const pad = 0.0003, bb = [box[0] - pad, box[1] - pad / 1.6, box[2] + pad, box[3] + pad / 1.6];
      const px = Math.min(8, 6000 / Math.max((bb[2] - bb[0]) * 111320 * Math.cos(52.36 * RAD), (bb[3] - bb[1]) * 110540));
      const img = await ortho(ORTHO, bb, px), kx = 111320 * Math.cos(((bb[1] + bb[3]) / 2) * RAD);
      const xy = (p: LngLat) => `${((p[0] - bb[0]) * kx * px).toFixed(1)},${((bb[3] - p[1]) * 110540 * px).toFixed(1)}`;
      const byStall = new Map(hits.map(h => [h.stall, h.distM]));
      const polys = instances.filter(i => STAND_PARTS.has(i.part) || i.part === 'stall-bare').map(i => {
        const bad = (byStall.get(i.stall) ?? 9) < FACADE_CLEAR_M;
        return `<polygon points="${stallReach(i).map(xy).join(' ')}" fill="none" stroke="${bad ? '#ff7a00' : '#ffe600'}" stroke-width="${bad ? 3 : 2}"/>`;
      });
      const facades = near.map(r => `<polyline points="${r.map(xy).join(' ')}" fill="none" stroke="#ff2a2a" stroke-width="1.5" stroke-opacity="0.8"/>`);
      const kerbs = m.sides.map(s => `<polyline points="${s.kerb.map(xy).join(' ')}" fill="none" stroke="#00e5ff" stroke-width="1.5" stroke-dasharray="6 4"/>`);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${img.w}" height="${img.h}">${facades.join('')}${kerbs.join('')}${polys.join('')}</svg>`;
      const out = path.join(ROOT, 'artifacts/markets/ortho', `${m.id}-${ORTHO}.jpg`);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await sharp(img.buf).composite([{ input: Buffer.from(svg), top: 0, left: 0 }]).jpeg({ quality: 85 }).toFile(out);
      (report[m.id] as any).overlay = path.relative(ROOT, out);
    }
  }
  console.log(JSON.stringify(report, null, 2));
}

void main();
