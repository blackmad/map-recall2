/**
 * Eye-level frames of a compiled face chunk beside its strip (no world, nothing installed): the chunk from the street at a
 * cyclist's eye (1.7 m up, `--dist` m out, default the far side of the street: the panoramas' median distance + 6 m, at least 14 m), looking square at the
 * span of `--plots` (1-based, default all), with the strip photo cut to the same span above it. A staged chunk cannot
 * go through `house:frames` before the integrator installs it; this is the lane's in-situ look.
 *
 *   node --import tsx scripts/block-face/lean/eye-level.ts --face=<id> --glb=<chunk.glb> --out=<png> [--plots=3-4] [--glb-before=<chunk.glb>]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {closeRenderer, renderModels} from '../../building-recipes/render.ts';
import {FACES} from '../intake.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const face = arg('face')!, glb = arg('glb')!, out = arg('out')!, before = arg('glb-before');
const strip = JSON.parse(fs.readFileSync(path.join(FACES, face, 'strip.json'), 'utf8'));
const report = JSON.parse(fs.readFileSync(path.join(path.dirname(glb), 'report.json'), 'utf8'));
// Chunk x = strip x - shift (review.ts).
const shift = (report.frame.midRD[0] - strip.frame.midRD[0]) * strip.frame.uRD[0] + (report.frame.midRD[1] - strip.frame.midRD[1]) * strip.frame.uRD[1];
const spans = strip.spans as {x0M: number; x1M: number; px: [number, number]; panoramas: {distanceM: number}[]}[];
const [a, b] = (arg('plots') ?? `1-${spans.length}`).split('-').map(Number);
const sel = spans.slice(a - 1, (b || a));
const x0 = sel[0].x0M, x1 = sel.at(-1)!.x1M, mid = (x0 + x1) / 2 - shift;
const dists = spans.flatMap(s => s.panoramas.slice(0, 1).map(p => p.distanceM)).sort((p, q) => p - q);
const dist = +(arg('dist') ?? Math.max(14, dists[dists.length >> 1] + 6));
const W = 1400, H = 1000, top = strip.heightM;
// Wide enough for the span and the eaves: fov from the larger of the half-width and the height over the eye.
const ty = top * 0.45, deg = (v: number) => v * 180 / Math.PI;
const fov = Math.min(100, 1.1 * 2 * Math.max(Math.atan((top - ty) / dist), Math.atan(ty / dist), Math.atan((x1 - x0) / 2 * H / W / dist)) * 180 / Math.PI);
void deg;
const view = {eye: [mid, 1.7, dist], target: [mid, ty, 0], fov, width: W, height: H, background: '#d8e2ea'};
const files = [glb, ...(before ? [before] : [])];
const renders = [] as Buffer[];
for (const f of files) { const [img] = await renderModels([{file: f}], [view]); renders.push(img); }
await closeRenderer();
// The strip photo cut to the same span, scaled to the frame's width.
// Spans may run past the strip's ends (helmers-79-97, ruysch-307-393: the first or last plot partly off the picture).
const sm = await sharp(strip.image).metadata();
const px0 = Math.max(0, sel[0].px[0]), px1 = Math.min(sm.width!, sel.at(-1)!.px[1]);
const photo = await sharp(strip.image).extract({left: px0, top: 0, width: px1 - px0, height: Math.min(strip.height, sm.height!)}).resize({width: Math.round(W * 0.6)}).png().toBuffer();
const pm = await sharp(photo).metadata();
const label = (t: string, w: number) => Buffer.from(`<svg width="${w}" height="34"><rect width="100%" height="34" fill="#1f2328"/><text x="10" y="24" font-size="20" font-family="Helvetica" fill="#fff">${t}</text></svg>`);
const tiles: sharp.OverlayOptions[] = [{input: label(`photo (rectified strip), plots ${a}-${b || a}`, W), left: 0, top: 0}, {input: photo, left: Math.round((W - pm.width!) / 2), top: 34}];
let y = 34 + pm.height! + 6;
const names = ['after: eye level, 1.7 m', 'before: eye level, 1.7 m'];
renders.forEach((r, i) => { tiles.push({input: label(`${names[i]} (${dist.toFixed(1)} m out)`, W), left: 0, top: y}, {input: r, left: 0, top: y + 34}); y += 34 + H + 6; });
await sharp({create: {width: W, height: y, channels: 3, background: {r: 246, g: 247, b: 248}}}).composite(tiles).jpeg({quality: 85}).toFile(out);
console.log(out);
