/**
 * One front of a hand-made row close up: the street photo laid flat on the front (s along it, y up, a metre grid) beside the
 * model drawn square on at the same scale, and the model from below and to one side, as a rider sees it. For reading a
 * gable's heights off the photo and for checking a drawn part against it, one house at a time.
 *
 *   node --import tsx scripts/landmarks/front-pair.ts --id=korte-prinsengracht-97-101 --a=1.02,-10.38 --b=-8.43,5.84 --s=5.6,12.6 --y=12,18
 *     --a, --b     the front line in the model's metres (x east, z south), the viewer's left first (the builder's own A and B)
 *     --s, --y     the part of it to show
 *     --list       print the panoramas in reach, best first, and stop
 *     --pano=<id>  use this one; default the nearest square-on view with a published camera height
 *     --lift=<m>   the camera's height over the model's ground (default 2.44, the car's camera on level ground)
 *     --glb=<file> another build of the model; --before=<file> adds a column with it;  --out=<file.png>
 * Panoramas: Gemeente Amsterdam, CC BY 4.0.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {renderModelsNode} from '../../src/canalRecall/glbRaster/render.ts';
import {rigOf} from '../../src/canalRecall/glbRaster/look.ts';
import {directionToPixel, sampleEquirectangular} from '../../src/canalRecall/facade/rectify.ts';
import {lngLatToRd, rdToLngLat} from '../pand-reference/core.ts';
import {listPanos, type PanoPick} from '../pand-reference/select.ts';
import {loadPano} from '../pand-reference/rectify.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const two = (k: string): [number, number] => { const v = arg(k)?.split(',').map(Number); if (v?.length !== 2 || !v.every(Number.isFinite)) throw Error(`--${k}=<number>,<number>`); return [v[0], v[1]]; };
const id = arg('id');
if (!id) throw Error('--id=<model id>');
const entry = (JSON.parse(fs.readFileSync(path.join(ROOT, 'src/canalRecall/landmarks/manualCatalogue.json'), 'utf8')) as {id: string; modelUrl: string; surveyed?: {anchor: [number, number]; northOffsetDegrees?: number}}[]).find(e => e.id === id);
if (!entry?.surveyed) throw Error(`${id}: no surveyed model of that name`);
const [ax, az] = two('a'), [bx, bz] = two('b'), [s0, s1] = two('s'), [y0, y1] = two('y');
const L = Math.hypot(bx - ax, bz - az), u = [(bx - ax) / L, (bz - az) / L], n = [-u[1], u[0]];
const anchor = lngLatToRd(entry.surveyed.anchor), sm = (s0 + s1) / 2;
// model metres are true east and south of the anchor; RD's grid north is turned from true north by a fraction of a degree here
const north = rdToLngLat({x: anchor.x, y: anchor.y + 100}), turn = Math.atan2((north[0] - entry.surveyed.anchor[0]) * Math.cos(north[1] * Math.PI / 180), north[1] - entry.surveyed.anchor[1]);
const toModel = (lngLat: [number, number]) => { const p = lngLatToRd(lngLat), e = p.x - anchor.x, m = p.y - anchor.y; return [e * Math.cos(turn) + m * Math.sin(turn), -(m * Math.cos(turn) - e * Math.sin(turn))]; };
const mid = [ax + u[0] * sm, az + u[1] * sm];
const rdMid = {x: anchor.x + mid[0] * Math.cos(turn) + mid[1] * Math.sin(turn), y: anchor.y + mid[0] * Math.sin(turn) - mid[1] * Math.cos(turn)};

const picks = (await listPanos(rdMid, 60)).map(record => {
  const at = toModel([record.geometry.coordinates[0], record.geometry.coordinates[1]]), out = (at[0] - ax) * n[0] + (at[1] - az) * n[1], s = (at[0] - ax) * u[0] + (at[1] - az) * u[1];
  return {record, at, out, s, id: record.pano_id as string, date: String(record.timestamp).slice(0, 10), z: Number(record.geometry.coordinates[2] ?? 0)};
}).filter(p => p.out > 4).sort((p, q) => (Math.abs(p.s - sm) * 2 + Math.abs(p.out - 16)) - (Math.abs(q.s - sm) * 2 + Math.abs(q.out - 16)));
if (process.argv.includes('--list')) { for (const p of picks.slice(0, 40)) console.log(p.id, p.date, `${p.out.toFixed(1)} m off, ${(p.s - sm).toFixed(1)} m aside, height ${p.z}`); process.exit(0); }
const pick = arg('pano') ? picks.find(p => p.id === arg('pano')) : picks[0];
const PX = Math.min(110, Math.floor(900 / (s1 - s0))), W = Math.round((s1 - s0) * PX), H = Math.round((y1 - y0) * PX), eye = Number(arg('lift') ?? 2.44);
const label = (t: string) => ({input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="22"><rect width="100%" height="100%" fill="#fff"/><text x="4" y="16" font-family="sans-serif" font-size="14">${t}</text></svg>`), top: 0, left: 0});
const tiles: Buffer[] = [];
if (pick) {
  const pano = await loadPano({panoId: pick.id, record: pick.record} as PanoPick);
  if (!pano) throw Error(`${pick.id}: no picture`);
  const px = Buffer.alloc(W * H * 3), c = [0, 0, 0];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const s = s0 + (i + 0.5) / PX, y = y1 - (j + 0.5) / PX, dx = ax + u[0] * s - pick.at[0], dz = az + u[1] * s - pick.at[1];
    sampleEquirectangular(pano.img, ...directionToPixel([dx, -dz, y - eye], pano.img, 'centre'), c);
    for (let k = 0; k < 3; k++) px[(j * W + i) * 3 + k] = c[k];
  }
  const grid: string[] = [];
  for (let s = Math.ceil(s0); s < s1; s++) grid.push(`<path d="M${(s - s0) * PX} ${H - 12}V${H}" stroke="red"/><text x="${(s - s0) * PX + 2}" y="${H - 2}" font-size="11" fill="red">${s}</text>`);
  for (let y = Math.ceil(y0); y < y1; y++) grid.push(`<path d="M0 ${(y1 - y) * PX}H12" stroke="red"/><text x="14" y="${(y1 - y) * PX + 4}" font-size="11" fill="red">${y}</text>`);
  tiles.push(await sharp(px, {raw: {width: W, height: H, channels: 3}}).composite([{input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${grid.join('')}</svg>`)}, label(`photo ${pick.date}, ${pick.out.toFixed(0)} m off`)]).png().toBuffer());
  console.log(`photo ${pick.id}`);
}
const models: [string, string][] = [...(arg('before') ? [['before', arg('before')!] as [string, string]] : []), ['model', arg('glb') ?? path.join(ROOT, 'public/canal-drive', entry.modelUrl)]];
const D = 60, yc = (y0 + y1) / 2, at = (s: number, y: number, o: number) => [ax + u[0] * s + n[0] * o, y, az + u[1] * s + n[1] * o];
const light = rigOf({sky: '#dfeaf2', ground: '#6b7480', hemi: 1.3, sun: '#fff6e8', sunIntensity: 2.2, sunAt: [n[0] * 0.8 - u[0] * 0.6, 0.9, n[1] * 0.8 - u[1] * 0.6]});
for (const [name, file] of models) {
  const views = [
    {eye: at(sm, yc, D), target: at(sm, yc, 0), fov: 2 * Math.atan((y1 - y0) / 2 / D) * 180 / Math.PI, width: W, height: H, near: 1, far: 500},
    {eye: at(sm - (s1 - s0) * 0.9, 1.7, Math.max(7, (y1 - y0) * 1.4)), target: at(sm, yc, 0), fov: 34, width: W, height: H, near: 0.5, far: 500}];
  const shots = await renderModelsNode([{file, rotationY: -(entry.surveyed.northOffsetDegrees ?? 0) * Math.PI / 180}], views, {look: 'gallery', light, forceDoubleSided: false, background: '#c9d6e0', ground: null});
  for (const [i, s] of shots.entries()) tiles.push(await sharp(s).composite([label(`${name}${i ? ', from the street' : ''}`)]).png().toBuffer());
}
const out = path.resolve(arg('out') ?? path.join(ROOT, `artifacts/front-pair/${id}.png`));
fs.mkdirSync(path.dirname(out), {recursive: true});
await sharp({create: {width: tiles.length * (W + 6), height: H, channels: 3, background: '#fff'}}).composite(tiles.map((input, i) => ({input, left: i * (W + 6), top: 0}))).png().toFile(out);
console.log(out);
