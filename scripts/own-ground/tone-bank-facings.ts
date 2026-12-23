// The tone of each paved bank in bankFacings.json, read off the air photo: some are pale concrete, most are weathered and
// overgrown (A10 at the Henk Sneevlietweg). Adds `t` per bank: 'pale' | 'stone' | 'green'; none where the photo shows only shade.
//
//   npx tsx scripts/own-ground/tone-bank-facings.ts [--jobs=6]
//
// Source: PDOK Luchtfoto (Beeldmateriaal.nl, CC BY 4.0), layer Actueel_orthoHR at 0.2 m. Resumable: the medians are kept in
// artifacts/own-ground/raw/bgt-slopes/tones.json (not committed).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { onFacing } from '../../src/canalRecall/ownGround/levels/slopePaving.ts';

type Ring = [number, number][];
interface Bank { id: string; g: Ring[]; t?: string; /** From stage-steep-berms.ts, its tone looked at by eye. */ s?: 1 }
const FILE = 'src/canalRecall/ownGround/bankFacings.json', CACHE = 'artifacts/own-ground/raw/bgt-slopes/tones.json', PX_M = 0.2, SHADE = 62, MIN_PX = 40, /** Round the bank: the service answers a picture under some 100 pixels wide with a blank. */ MARGIN_M = 15;
const banks = JSON.parse(readFileSync(FILE, 'utf8')) as Bank[], tones: Record<string, [number, number, number, number]> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
const keyOf = (b: Bank) => `${b.id}/${b.g[0][0]}`;

async function median(b: Bank): Promise<[number, number, number, number]> {
  const xs = b.g[0].map(p => p[0]), ys = b.g[0].map(p => p[1]), x0 = Math.min(...xs) - MARGIN_M / 68000, x1 = Math.max(...xs) + MARGIN_M / 68000, y0 = Math.min(...ys) - MARGIN_M / 111000, y1 = Math.max(...ys) + MARGIN_M / 111000;
  const w = Math.max(8, Math.min(400, Math.round((x1 - x0) * 68000 / PX_M))), h = Math.max(8, Math.min(400, Math.round((y1 - y0) * 111000 / PX_M)));
  const url = `https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&request=GetMap&version=1.3.0&layers=Actueel_orthoHR&styles=&crs=EPSG:4326&bbox=${y0},${x0},${y1},${x1}&width=${w}&height=${h}&format=image/jpeg`;
  let rgb: Buffer | null = null; const px: number[][] = [];
  // A blank white picture says nothing: asked again of the coarser layer, and after a few tries the bank has no tone.
  for (let n = 0; !rgb; n++) { try { const r = await fetch(n % 2 ? url.replace('orthoHR', 'ortho25') : url, { headers: { 'User-Agent': 'map-recall-own-ground/1 (slopes build script)' } }); if (!r.ok || !(r.headers.get('content-type') ?? '').includes('jpeg')) throw new Error(`${r.status}`); const q = execFileSync('magick', ['jpg:-', '-depth', '8', 'rgb:-'], { input: Buffer.from(await r.arrayBuffer()), maxBuffer: 1 << 26 }); if (q.every(v => v >= 248)) throw new Error('blank'); rgb = q; } catch (e) { if (n > 5) { if (String(e).includes('blank')) return [0, 0, 0, 0]; throw e; } await new Promise(r => setTimeout(r, 1500 * (n + 1))); } }
  const area = [{ rings: b.g, box: [x0, y0, x1, y1] as [number, number, number, number] }];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!onFacing(area, x0 + (i + 0.5) / w * (x1 - x0), y1 - (j + 0.5) / h * (y1 - y0))) continue; const k = (j * w + i) * 3, q = [rgb[k], rgb[k + 1], rgb[k + 2]]; if ((q[0] + q[1] + q[2]) / 3 >= SHADE) px.push(q); }
  const mid = (c: number) => px.map(q => q[c]).sort((a, z) => a - z)[px.length >> 1] ?? 0;
  return [mid(0), mid(1), mid(2), px.length];
}
/** Lit concrete reads light and grey; weathered blocks darker or browner; an overgrown bank greener than red. */
export function toneOf([r, g, b, n]: readonly number[]): string | undefined {
  if (n < MIN_PX) return undefined;
  const lum = (r + g + b) / 3;
  return g >= r + 2 && g - b >= 14 ? 'green' : lum >= 145 && r - b < 20 ? 'pale' : 'stone';
}
const todo = banks.filter(b => !b.s && !tones[keyOf(b)]), jobs = Number(process.argv.find(a => a.startsWith('--jobs='))?.slice(7) ?? 6); let done = 0;
await Promise.all(Array.from({ length: Math.min(6, jobs) }, async () => { for (let b; (b = todo.shift());) { tones[keyOf(b)] = await median(b); if (++done % 200 === 0) { writeFileSync(CACHE, JSON.stringify(tones)); console.log(done); } } }));
writeFileSync(CACHE, JSON.stringify(tones));
const count: Record<string, number> = {};
for (const b of banks) { if (b.s) continue; const t = toneOf(tones[keyOf(b)]); delete b.t; if (t) b.t = t; count[t ?? 'shade'] = (count[t ?? 'shade'] ?? 0) + 1; }
writeFileSync(FILE, `[\n${banks.map(b => JSON.stringify(b)).join(',\n')}\n]\n`); console.log(count);
