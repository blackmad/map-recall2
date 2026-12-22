/**
 * One front of a hand-made row close up: the street photo laid flat on the front (s along it, y up, a metre grid) beside the
 * model drawn square on at the same scale, and the model from below and to one side, as a rider sees it. Houses without a
 * model: `front-photo.ts`. For reading a
 * gable's heights off the photo and for checking a drawn part against it, one house at a time.
 *
 *   node --import tsx scripts/landmarks/front-pair.ts --id=korte-prinsengracht-97-101 --a=1.02,-10.38 --b=-8.43,5.84 --s=5.6,12.6 --y=12,18
 *     --a, --b     the front line in the model's metres (x east, z south), the viewer's left first (the builder's own A and B)
 *     --s, --y     the part of it to show
 *     --list       print the panoramas in reach, best first, and stop
 *     --pano=<id>  use this one; default the best: square on, bare trees, some 19 m off (`frontPhoto.ts`)
 *     --lift=<m>   the camera's height over the model's ground, when the photo's window rows stand off the model's
 *     --no-grid    the photo without its metre lines;  --no-photo  the model alone (the city's server can be away)
 *     --glb=<file> another build of the model; --before=<file> adds a column with it;  --out=<file.png>
 * Panoramas: Gemeente Amsterdam, CC BY 4.0.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {renderModelsNode} from '../../src/canalRecall/glbRaster/render.ts';
import {rigOf} from '../../src/canalRecall/glbRaster/look.ts';
import {eyeOver, labelSvg, localFrame, panosOfFront, photoOfFront, streetNap, type XZ} from './frontPhoto.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const two = (k: string): XZ => { const v = arg(k)?.split(',').map(Number); if (v?.length !== 2 || !v.every(Number.isFinite)) throw Error(`--${k}=<number>,<number>`); return [v[0], v[1]]; };
const id = arg('id');
if (!id) throw Error('--id=<model id>');
const entry = (JSON.parse(fs.readFileSync(path.join(ROOT, 'src/canalRecall/landmarks/manualCatalogue.json'), 'utf8')) as {id: string; modelUrl: string; surveyed?: {anchor: [number, number]; northOffsetDegrees?: number}}[]).find(e => e.id === id);
if (!entry?.surveyed) throw Error(`${id}: no surveyed model of that name`);
const [ax, az] = two('a'), [bx, bz] = two('b'), [s0, s1] = two('s'), [y0, y1] = two('y');
const L = Math.hypot(bx - ax, bz - az), u = [(bx - ax) / L, (bz - az) / L], n = [-u[1], u[0]], sm = (s0 + s1) / 2, line = {a: [ax, az] as XZ, b: [bx, bz] as XZ};
const picks = process.argv.includes('--no-photo') ? [] : await panosOfFront(localFrame(entry.surveyed.anchor), line, sm);
if (process.argv.includes('--list')) { for (const p of picks.slice(0, 40)) console.log(p.id, p.date, `${p.out.toFixed(1)} m off, ${p.aside.toFixed(1)} m aside${p.boat ? ', from a boat' : ''}, height ${p.nap?.toFixed(2) ?? 'unknown'}`); process.exit(0); }
const pick = arg('pano') ? picks.find(p => p.id === arg('pano')) : picks[0];
const PX = Math.min(110, Math.floor(900 / (s1 - s0))), W = Math.round((s1 - s0) * PX), H = Math.round((y1 - y0) * PX);
const label = (t: string) => ({input: labelSvg(t, W), top: 0, left: 0});
const tiles: Buffer[] = [];
if (pick) {
  const outline = path.join(ROOT, `scripts/landmarks/${id}-footprints.json`);
  const ground = (fs.existsSync(outline) ? (JSON.parse(fs.readFileSync(outline, 'utf8')) as {groundNAP?: number}).groundNAP : undefined) ?? streetNap(picks) ?? 0.8;
  const eye = Number(arg('lift') ?? eyeOver(pick, ground)), photo = await photoOfFront(line, pick, eye, [s0, s1], [y0, y1], PX, !process.argv.includes('--no-grid'));
  if (!photo) throw Error(`${pick.id}: no picture`);
  tiles.push(await sharp(photo.png).composite([label(`photo ${pick.date}, ${pick.out.toFixed(0)} m off${pick.boat ? ', boat' : ''}`)]).png().toBuffer());
  console.log(`photo ${pick.id}, camera ${eye.toFixed(2)} m up`);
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
