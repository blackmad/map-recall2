/**
 * Before/after sheets for measured shader grids (lane large-ordinary-20261122). Per house and per named crop
 * (map-recall2-source-data pand-reference-walls/<pand>/<tag>.jpg, rectified on the 3DBAG wall at its own px/m): the
 * rectified photo, the installed GLB's elevation of that same wall (before) and today's compile of the intent (after),
 * stacked at one width so the rows line up, then a gallery-size three-quarter view of both from that side. Drawn in
 * Node (glbRaster with the shader window grid, glbRaster/windowGrid.ts). Never installs: the after GLB goes to
 * artifacts/large-grid/<id>/after.glb.
 *
 *   node --import tsx scripts/large-grid/sheet.ts --plan=<json [{id, crops: [tag]}]> --out=<dir> [--only=id,id] [--no-after]
 *     [--before=<dir of recipe-large-<id>.glb>] [--source-data=~/Code/map-recall2-source-data]
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';
import {canalhouseGroupToGlb} from '../canalhouse-recipes/export-glb.ts';
import {compileBuilding} from '../../src/canalRecall/buildingRecipe/compile.ts';
import {validateLargeIntent} from '../../src/canalRecall/buildingRecipe/largeIntent.ts';
import {trustFactsGround, type BuildingFacts} from '../../src/canalRecall/buildingRecipe/facts.ts';
import {sharedTerrain} from '../lib/terrainField.ts';
import {rasteriseModels, glbFile} from '../../src/canalRecall/glbRaster/render.ts';
import {boxOf, resolveView} from '../../src/canalRecall/glbRaster/views.ts';
import {pt} from '../../src/canalRecall/blockBuilding/panels.ts';

const arg = (k: string, d = '') => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const plan = JSON.parse(fs.readFileSync(arg('plan'), 'utf8')) as {id: string; crops: string[]; label?: string}[];
const out = arg('out'), only = arg('only').split(',').filter(Boolean), noAfter = process.argv.includes('--no-after');
const beforeDir = arg('before', 'public/canal-drive/models/ordinary-buildings');
const sourceData = arg('source-data', path.join(os.homedir(), 'Code/map-recall2-source-data'));
fs.mkdirSync(out, {recursive: true});
const W = 1400, LABEL = 34;
const esc = (s: string) => s.replace(/[<>&"]/g, c => ({'<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;'}[c]!));
const label = (text: string, w = W, bg = '#eeeae0') => Buffer.from(`<svg width="${w}" height="${LABEL}"><rect width="100%" height="100%" fill="${bg}"/><text x="8" y="23" font-family="Helvetica" font-size="18" font-weight="bold">${esc(text)}</text></svg>`);
const png = async (img: {width: number; height: number; rgba: Uint8ClampedArray | Uint8Array}) => sharp(Buffer.from(img.rgba.buffer, img.rgba.byteOffset, img.rgba.byteLength), {raw: {width: img.width, height: img.height, channels: 4}}).removeAlpha().png().toBuffer();
const sheets: string[] = [];

for (const item of plan) {
  if (only.length && !only.includes(item.id)) continue;
  const dir = `scripts/building-recipes/houses/${item.id}`;
  const intent = validateLargeIntent(JSON.parse(fs.readFileSync(`${dir}/intent.json`, 'utf8')));
  const facts: BuildingFacts = trustFactsGround(JSON.parse(fs.readFileSync(`${dir}/facts.json`, 'utf8')), sharedTerrain());
  const work = path.join('artifacts/large-grid', item.id); fs.mkdirSync(work, {recursive: true});
  const before = path.join(beforeDir, `recipe-large-${item.id}.glb`), after = path.join(work, 'after.glb');
  const built = compileBuilding(intent, facts);
  if (built.kind !== 'large') throw Error(`${item.id}: not a large recipe`);
  if (!noAfter) {
    const glb = await canalhouseGroupToGlb(intent.id, built.group, {metreUvs: true, slotFor: m => m.userData.materialSlot as string, maxBytes: 2_000_000});
    fs.writeFileSync(after, glb.bytes);
    console.log(`${item.id}: after ${glb.triangles} tris ${glb.bytes.length} B (before ${fs.statSync(before).size} B)`);
  }
  const walls = JSON.parse(fs.readFileSync(path.join(sourceData, 'pand-reference-walls', intent.pandId, 'walls.json'), 'utf8')).walls as {tag: string; wallRD: {a: number[]; b: number[]}; ppm: number; wallWidthM: number; wallHeightM: number; baseZ: number; capturedAt: string; bearing: number}[];
  const anchor = built.anchorRD, ground = facts.heights.groundNAP;
  const loc = (p: number[]): [number, number] => [p[0] - anchor[0], anchor[1] - p[1]];
  const comps: sharp.OverlayOptions[] = [];
  let y = 0;
  const push = async (buf: Buffer, h: number) => { comps.push({input: buf, top: y, left: 0}); y += h; };
  await push(label(`${item.id} (${intent.pandId}) ${item.label ?? ''} — photo | before (installed) | after (this compile)`, W, '#d8e4d0'), LABEL);
  // One block per measured grid entry: the crop it was read from (evidence), then the largest panel the entry paints,
  // as an elevation and a three-quarter view, before and after. Without entries (a before-only run): the crops alone.
  const fits = built.recipe.other.gridFits ?? [], slotOf = built.recipe.other.gridPanelSlot ?? {};
  const blocks = fits.length ? fits.map((f, k) => ({crop: item.crops[Math.min(k, item.crops.length - 1)], f})) : item.crops.map(crop => ({crop, f: null}));
  for (const {crop: tag, f} of blocks) {
    const w = walls.find(x => x.tag === tag);
    if (!w) { console.warn(`${item.id}: no crop ${tag}`); continue; }
    const file = path.join(sourceData, 'pand-reference-walls', intent.pandId, `${tag}.jpg`);
    const H = Math.round(W * w.wallHeightM / w.wallWidthM);
    await push(label(`${tag} ${w.capturedAt} bearing ${w.bearing}° ${w.wallWidthM.toFixed(1)} x ${w.wallHeightM.toFixed(1)} m: the crop read`), LABEL);
    await push(await sharp(file).resize(W, H, {fit: 'fill'}).png().toBuffer(), H);
    // the wall drawn: the entry's largest grid panel, else the crop's own wall
    let a: [number, number], b: [number, number], v0: number, v1: number, what: string;
    const own = f ? built.panels.filter(p => slotOf[p.index] === f.slot).sort((x, y) => y.area - x.area)[0] : undefined;
    if (own) {
      const pa = pt(own, own.uMin, 0), pb = pt(own, own.uMax, 0);
      a = [pa[0], pa[2]]; b = [pb[0], pb[2]]; v0 = Math.max(0, own.vMin); v1 = own.vMax;
      what = `grid panel ${own.index} (${(own.uMax - own.uMin).toFixed(1)} x ${own.vMax.toFixed(1)} m, ${f!.slot}: bay ${f!.metres.bayM.toFixed(2)} m, storeys ${f!.metres.storeyM.map(s => s.toFixed(2)).join('/')} m)`;
    } else {
      a = loc(w.wallRD.a); b = loc(w.wallRD.b); v0 = w.baseZ - ground; v1 = v0 + w.wallHeightM; what = 'the crop wall';
    }
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), Hd = Math.min(1100, Math.round(W * (v1 - v0) / len));
    for (const [tagName, glb] of [['before', before], ['after', after]] as const) {
      if (tagName === 'after' && noAfter) continue;
      const g = await glbFile(glb), box = boxOf(g.primitives.map(p => p.positions));
      // clip at 2.5 m in front of the wall (the front view's eye is 500 m out): a courtyard or rear wall is not hidden behind the outer ones
      const view = {...resolveView({kind: 'front', a, b, ppm: 30, v0, v1, pad: 0.5}, box), near: 497.5};
      const [img] = await rasteriseModels([{file: glb}], [view], {look: 'recipe', windowGrid: true, ground: null, background: '#c9d6e3'});
      await push(label(`${tagName}: elevation of ${what}`), LABEL);
      await push(await sharp(await png(img)).resize(W, Hd, {fit: 'fill'}).png().toBuffer(), Hd);
    }
    const tiles: Buffer[] = [];
    for (const glb of noAfter ? [before] : [before, after]) {
      const g = await glbFile(glb), box = boxOf(g.primitives.map(p => p.positions));
      const view = resolveView({kind: 'threeq', a, b, heightM: v1}, box, {width: 700, height: 460});
      const [img] = await rasteriseModels([{file: glb}], [view], {look: 'recipe', windowGrid: true, ground: {y: box.min[1] - 0.05, half: 400, color: '#b9b6ad'}});
      tiles.push(await png(img));
    }
    await push(label(`three-quarter of that wall: before${noAfter ? '' : ' | after'}`), LABEL);
    await push(await sharp({create: {width: W, height: 460, channels: 3, background: '#ffffff'}}).composite(tiles.map((t, i) => ({input: t, left: i * 700, top: 0}))).png().toBuffer(), 460);
  }
  const sheet = path.join(out, `${item.id}.jpg`);
  await sharp({create: {width: W, height: y, channels: 3, background: '#ffffff'}}).composite(comps).jpeg({quality: 80}).toFile(sheet);
  sheets.push(path.resolve(sheet));
  console.log(sheet);
}
console.log(JSON.stringify({sheets}, null, 1));
