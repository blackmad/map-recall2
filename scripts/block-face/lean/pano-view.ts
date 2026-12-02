/**
 * Lean faces Round E 1 (review only, nothing installed): the face model as the strip sees it. Per strip span, the chunk
 * is drawn from each panorama the strip fused for that span (pose from the panorama listing, lensFor as intake.ts
 * stripFace), looking square at the span's frontage plane (stripProjection.ts `panoView`: image plane parallel to the
 * facade, cut to the span), median-fused as the strip is, so a set-back roof, mansard or dormer is compressed exactly as
 * on the photo. The model-ortho render (review.ts) draws it plumb; the settles read the strip against that.
 *
 *   node --import tsx scripts/block-face/lean/pano-view.ts --face=<id> --dir=<run dir: chunk.glb, report.json[, review/model-ortho.png]> [--out=<png>] [--sheet=<png>] [--label=<text>] [--primary] [--before=<run dir> [--before-label=<text>]]
 *
 * Writes <dir>/review/model-pano.png (or --out), and with --sheet a sheet: photo, model as the strip sees it, 50 %
 * overlay, model orthographic; with the skyline per plot (strip | pano model | ortho model, m over the eaves). With
 * --before, a before/after pair in the same view instead: photo, after, before, overlay of after (before's
 * review/model-pano.png, drawn when missing).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {closeRenderer, renderModels} from '../../building-recipes/render.ts';
import {FACES} from '../intake.ts';
import {listPanos} from '../../pand-reference/select.ts';
import {lensFor} from '../../da-costa-block/neighbourhood-core.ts';
import {lowFrontFootMaxM, runFootOffset} from '../../../src/canalRecall/blockFace/stripFoot.ts';
import {medianFuse} from '../../../src/canalRecall/blockFace/strip.ts';
import {panoView} from '../../../src/canalRecall/blockFace/lean/stripProjection.ts';
import {readRaw, type Raw} from './windowSize.ts';
import {skyline} from './skyline.ts';
import {glbFile, pngOf} from '../../../src/canalRecall/glbRaster/render.ts';
import {buildScene} from '../../../src/canalRecall/glbRaster/look.ts';
import {rasteriseScene, srgbDecode} from '../../../src/canalRecall/glbRaster/raster.ts';
import {idOfByte, idOfCodeHex, MASK_STEP, OTHER_ID} from '../../../src/canalRecall/blockFace/lean/partMask.ts';

const SKY: [number, number, number] = [159, 184, 207];
type Strip = {image: string; pixelsPerMetre: number; width: number; height: number; heightM: number; groundNAP: number; frame: {midRD: number[]; uRD: number[]; nRD: number[]}; x0M: number; x1M: number; cameraHeightM?: number;
  spans: {pandId: string; px: [number, number]; panoramas: {panoId: string; distanceM: number; obliquityDeg: number}[]}[]};

/** The panorama poses of every span (RD x, y and NAP z), as intake.ts stripFace rectified with them. */
export async function spanPoses(strip: Strip): Promise<Map<string, {x: number; y: number; z: number}>> {
  const raw = await listPanos({x: strip.frame.midRD[0], y: strip.frame.midRD[1]}, Math.max(45, (strip.x1M - strip.x0M) / 2 + 30));
  const by = new Map(raw.map((p: any) => [p.pano_id as string, p]));
  const out = new Map<string, {x: number; y: number; z: number}>();
  for (const sp of strip.spans) for (const p of sp.panoramas) {
    const rec = by.get(p.panoId), lens = rec ? lensFor(rec, strip.groundNAP) : null;
    if (!lens) continue;
    out.set(p.panoId, {x: lens.pose.x, y: lens.pose.y, z: strip.cameraHeightM !== undefined ? strip.groundNAP + strip.cameraHeightM : lens.pose.z});
  }
  return out;
}

/**
 * The part mask (lean/partMask.ts) of a painted chunk drawn from one view: unlit, no supersampling, black where nothing is
 * drawn; the red byte is the part id (idOfByte).
 */
async function renderMask(glb: string, v: {eye: number[]; target: number[]; fov: number; width: number; height: number}): Promise<Buffer> {
  const g = await glbFile(glb);
  const coded = {...g, materials: g.materials.map(m => {
    const id = idOfCodeHex(m.name.split('_')[0]), r = srgbDecode(id * MASK_STEP / 255);
    return {...m, unlit: true, baseColorTexture: null, baseColor: [r, 0, 0, 1] as [number, number, number, number], emissive: [0, 0, 0] as [number, number, number], alphaMode: 'OPAQUE' as const};
  })};
  const scene = buildScene([{glb: coded}], {look: 'flat', ground: null, forceDoubleSided: true});
  return pngOf(rasteriseScene(scene, {eye: v.eye, target: v.target, fov: v.fov, width: v.width, height: v.height}, {supersample: 1, background: [0, 0, 0]}));
}

/** Per pixel, the commonest id over the crops (a mask is fused by vote, not by median). */
function modeFuse(crops: Uint8ClampedArray[], w: number, h: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h * 4), n = new Uint16Array(OTHER_ID + 1);
  for (let i = 0; i < w * h; i++) {
    n.fill(0);
    for (const c of crops) n[idOfByte(c[i * 4])]++;
    let best = 0;
    for (let k = 1; k <= OTHER_ID; k++) if (n[k] > n[best]) best = k;
    out[i * 4] = best * MASK_STEP; out[i * 4 + 3] = 255;
  }
  return out;
}

/**
 * The model drawn as the strip sees it: strip-sized RGB, sky where nothing is drawn (the strip's grey where no pose).
 * With `mask` (a painted chunk, lean/partMask.ts), the part-id mask in the same frame instead: red byte = id, 0 = none.
 */
export async function modelAsStrip(face: string, dir: string, o: {primary?: boolean; mask?: string} = {}): Promise<{png: Buffer; cams: {pandId: string; standoffM: number[]; heightM: number[]}[]}> {
  const strip: Strip = JSON.parse(fs.readFileSync(path.join(FACES, face, 'strip.json'), 'utf8'));
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  const glb = o.mask ?? path.join(dir, 'chunk.glb'), fr = report.frame as {midRD: number[]; uRD: number[]; nRD: number[]};
  const BG: [number, number, number] = o.mask ? [0, 0, 0] : SKY;
  const local = (rd: readonly number[]): [number, number] => [(rd[0] - fr.midRD[0]) * fr.uRD[0] + (rd[1] - fr.midRD[1]) * fr.uRD[1], (rd[0] - fr.midRD[0]) * fr.nRD[0] + (rd[1] - fr.midRD[1]) * fr.nRD[1]];
  const poses = await spanPoses(strip), W = strip.width, H = strip.height, ppm = strip.pixelsPerMetre, top = strip.heightM;
  const canvas = Buffer.alloc(W * H * 3, o.mask ? 0 : 128), cams: {pandId: string; standoffM: number[]; heightM: number[]}[] = [];
  for (const sp of strip.spans) {
    const facts = JSON.parse(fs.readFileSync(path.join(FACES, face, 'pands', sp.pandId, 'facts.json'), 'utf8'));
    let [a, b] = (facts.fronts[0].endpointsRD as number[][]).map(local);
    if (a[0] > b[0]) [a, b] = [b, a];
    const crops: Uint8ClampedArray[] = [], cam = {pandId: sp.pandId, standoffM: [] as number[], heightM: [] as number[]};
    const wpx = sp.px[1] - sp.px[0];
    for (const p of (o.primary ? sp.panoramas.slice(0, 1) : sp.panoramas)) {
      const pose = poses.get(p.panoId);
      if (!pose) continue;
      const [ex, ez] = local([pose.x, pose.y]), v = panoView({eye: [ex, pose.z - strip.groundNAP, ez], a, b, topM: top, ppm});
      if (!v) continue;
      cam.standoffM.push(+v.standoffM.toFixed(2)); cam.heightM.push(+(pose.z - strip.groundNAP).toFixed(2));
      const [img] = o.mask ? [await renderMask(glb, v)] : await renderModels([{file: glb}], [{eye: v.eye, target: v.target, fov: v.fov, width: v.width, height: v.height, background: '#9fb8cf', noGround: true}]);
      // The crop may run past the render's edge by a pixel of rounding: extend with sky.
      const ext = await sharp(img).extend({top: 4, bottom: 4, left: 4, right: 4, background: {r: BG[0], g: BG[1], b: BG[2]}}).toBuffer();
      const cut = await sharp(ext).extract({left: v.crop.left + 4, top: v.crop.top + 4, width: v.crop.width, height: v.crop.height}).resize(wpx, H, o.mask ? {fit: 'fill', kernel: 'nearest'} : {fit: 'fill'}).ensureAlpha().raw().toBuffer();
      crops.push(new Uint8ClampedArray(cut.buffer, cut.byteOffset, cut.length));
    }
    cams.push(cam);
    if (!crops.length) continue;
    const fused = o.mask ? modeFuse(crops, wpx, H) : medianFuse(crops, wpx, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < wpx; x++) {
      const X = sp.px[0] + x;
      if (X < 0 || X >= W) continue;
      const si = (y * wpx + x) * 4, di = (y * W + X) * 3;
      canvas[di] = fused[si]; canvas[di + 1] = fused[si + 1]; canvas[di + 2] = fused[si + 2];
    }
  }
  // review.ts: the model stands on the strip's facade foot, eaves kept (the same row warp as model-ortho.png).
  const stripRaw = await readRaw(strip.image);
  const foot = runFootOffset(stripRaw, strip, true, lowFrontFootMaxM(report.perPand.map((pp: any) => pp.eavesM)));
  let out = canvas;
  if (foot.offsetM) {
    const eaves = [...report.perPand.map((p: any) => p.eavesM)].sort((p: number, q: number) => p - q)[report.perPand.length >> 1], k = (eaves - foot.offsetM) / eaves;
    out = Buffer.alloc(canvas.length);
    for (let y = 0; y < H; y++) {
      const hm = ((H - y) / ppm - foot.offsetM) / k, my = Math.round(H - hm * ppm);
      if (hm < 0 || my < 0 || my >= H) { for (let x = 0; x < W; x++) out.set(BG, (y * W + x) * 3); continue; }
      canvas.copy(out, y * W * 3, my * W * 3, (my + 1) * W * 3);
    }
  }
  return {png: await sharp(out, {raw: {width: W, height: H, channels: 3}}).png().toBuffer(), cams};
}

const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
/** Per plot: the median skyline top (m over the drawn eaves) of strip, pano model and ortho model, columns where all three read. */
export function skylineTable(strip: Strip, eaves: Map<string, number>, s: Raw, pano: Raw, ortho: Raw | null) {
  return strip.spans.map((sp, i) => {
    const e = eaves.get(sp.pandId) ?? NaN, a = skyline(s, sp.px, strip.pixelsPerMetre, 'strip').tops, b = skyline(pano, sp.px, strip.pixelsPerMetre, 'render').tops;
    const c = ortho ? skyline(ortho, sp.px, strip.pixelsPerMetre, 'render').tops : b;
    const k = a.map((_, j) => j).filter(j => a[j] !== null && b[j] !== null && c[j] !== null);
    const m = (t: (number | null)[]) => +(median(k.map(j => t[j]!)) - e).toFixed(2);
    return {plot: i + 1, pandId: sp.pandId, eavesM: e, cols: k.length, strip: m(a), pano: m(b), ortho: ortho ? m(c) : null};
  });
}

if (process.argv[1]?.endsWith('lean/pano-view.ts')) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, dir = arg('dir')!, outPng = arg('out') ?? path.join(dir, 'review', 'model-pano.png'), sheet = arg('sheet');
  const strip: Strip = JSON.parse(fs.readFileSync(path.join(FACES, face, 'strip.json'), 'utf8'));
  const {png, cams} = await modelAsStrip(face, dir, {primary: process.argv.includes('--primary')});
  await closeRenderer();
  fs.mkdirSync(path.dirname(outPng), {recursive: true});
  fs.writeFileSync(outPng, png);
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  const eaves = new Map<string, number>((report.perPand as {pand: string; eavesM: number}[]).map(p => [p.pand, p.eavesM]));
  const orthoFile = path.join(dir, 'review', 'model-ortho.png');
  const s = await readRaw(strip.image), pano = await readRaw(outPng), ortho = fs.existsSync(orthoFile) ? await readRaw(orthoFile) : null;
  const table = skylineTable(strip, eaves, s, pano, ortho);
  for (const r of table) {
    const c = cams[r.plot - 1];
    console.log(`plot ${r.plot} ${r.pandId.slice(-6)} eaves ${r.eavesM.toFixed(2)}: skyline over the eaves strip ${r.strip} | model as the strip sees it ${r.pano} | ortho ${r.ortho} m (${r.cols} cols; cameras ${c.standoffM.join('/')} m out, ${c.heightM.join('/')} m up)`);
  }
  fs.writeFileSync(outPng.replace(/\.png$/, '.json'), JSON.stringify({face, dir, plots: table, cameras: cams}, null, 1) + '\n');
  if (sheet) {
    fs.mkdirSync(path.dirname(sheet), {recursive: true});
    const W = strip.width, H = strip.height, photo = await sharp(strip.image).resize(W, H, {fit: 'fill'}).png().toBuffer();
    const overlay = await sharp(photo).composite([{input: await sharp(png).ensureAlpha(0.5).png().toBuffer(), blend: 'over'}]).png().toBuffer();
    const label = (t: string) => Buffer.from(`<svg width="${W}" height="30"><rect width="100%" height="30" fill="#1f2328"/><text x="8" y="21" font-size="16" font-family="Helvetica" fill="#fff">${t.replace(/&/g, '&amp;')}</text></svg>`);
    const lines = (img: Buffer) => sharp(img).composite([{input: Buffer.from(`<svg width="${W}" height="${H}">${strip.spans.map(sp => `<line x1="${sp.px[0]}" y1="0" x2="${sp.px[0]}" y2="${H}" stroke="#ff2d55" stroke-width="1"/>`).join('')}${Array.from({length: Math.floor(strip.heightM)}, (_, m) => `<line x1="0" y1="${H - m * strip.pixelsPerMetre}" x2="${m % 5 ? 6 : 14}" y2="${H - m * strip.pixelsPerMetre}" stroke="#fff"/>`).join('')}</svg>`)}]).png().toBuffer();
    const before = arg('before');
    let beforePng: Buffer | null = null;
    if (before) {
      const bf = path.join(before, 'review', 'model-pano.png');
      if (!fs.existsSync(bf)) { const r = await modelAsStrip(face, before, {primary: process.argv.includes('--primary')}); await closeRenderer(); fs.mkdirSync(path.dirname(bf), {recursive: true}); fs.writeFileSync(bf, r.png); }
      beforePng = fs.readFileSync(bf);
    }
    const rows: [string, Buffer][] = beforePng ? [
      [`1. photo strip, rectified (${strip.pixelsPerMetre} px/m; Gemeente Amsterdam panoramas, CC BY 4.0)`, photo],
      [`2. after${arg('label') ? ': ' + arg('label') : ''}, as the strip sees it`, png],
      [`3. before${arg('before-label') ? ': ' + arg('before-label') : ''}, as the strip sees it`, beforePng],
      ['4. overlay 50 %: photo under after', overlay],
    ] : [
      [`1. photo strip, rectified (${strip.pixelsPerMetre} px/m; Gemeente Amsterdam panoramas, CC BY 4.0)`, photo],
      [`2. model as the strip sees it: each span drawn from its panoramas (${cams.map(c => c.standoffM[0]).join('/')} m out), image plane on the facade${arg('label') ? ' · ' + arg('label') : ''}`, png],
      ['3. overlay 50 %: photo under model 2', overlay],
      ...(ortho ? [['4. model orthographic (review.ts model-ortho, what the settles read)', fs.readFileSync(orthoFile)] as [string, Buffer]] : []),
    ];
    const table2 = Buffer.from(`<svg width="${W}" height="${22 * (table.length + 1) + 8}"><rect width="100%" height="100%" fill="#1f2328"/><text x="8" y="20" font-size="15" font-family="Helvetica" fill="#fff">skyline over the eaves (median, m): strip | model as seen | model ortho</text>${table.map((r, i) => `<text x="8" y="${42 + 22 * i}" font-size="15" font-family="Helvetica" fill="#ddd">plot ${r.plot} ${r.pandId.slice(-6)} (eaves ${r.eavesM.toFixed(2)}): ${r.strip} | ${r.pano} | ${r.ortho ?? '-'}</text>`).join('')}</svg>`);
    const tiles: sharp.OverlayOptions[] = [];
    let y = 0;
    for (const [t, img] of rows) { tiles.push({input: label(t), left: 0, top: y}, {input: await lines(img), left: 0, top: y + 30}); y += 30 + H + 6; }
    tiles.push({input: table2, left: 0, top: y}); y += 22 * (table.length + 1) + 8;
    await sharp({create: {width: W, height: y, channels: 3, background: '#f6f7f8'}}).composite(tiles).png().toFile(sheet);
    console.log(sheet);
  }
}
