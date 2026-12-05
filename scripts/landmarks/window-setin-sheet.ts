/**
 * Before/after contact sheet for the window set-in pass (set-in-parts.ts): per model, the same close oblique pose on the
 * facade with the most set-in panes, rendered from the old GLB (e.g. origin/main's, extracted to --before) and the current
 * one, with the window-grid score and sticker share of each. Node raster (src/canalRecall/glbRaster), no browser.
 *
 *   node --import tsx scripts/landmarks/window-setin-sheet.ts --ids=a,b --before=<dir of old GLBs> --out=<sheet.png>
 *        [--models=public/canal-drive/models] [--tile=560]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {renderModelsNode} from '../../src/canalRecall/glbRaster/render.ts';
import {measureWindowGrid, type WindowGridReport} from '../../src/canalRecall/landmarks/windowGridAudit.ts';
import {loadMaterialSoup} from './material-soup.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const ids = (arg('ids') ?? '').split(',').filter(Boolean);
const beforeDir = arg('before'), out = arg('out');
const models = arg('models') ?? 'public/canal-drive/models';
const TILE = Number(arg('tile') ?? 560), TH = Math.round(TILE * 0.75), LABEL = 30;
if (!ids.length || !beforeDir || !out) { console.error('--ids, --before and --out are required'); process.exit(2); }

/** A close oblique pose on the facade with the `rank`-th most set-in (inset) panes. */
function poseOf(r: WindowGridReport, flip = 1, rank = 0) {
  const runs = r.runs.map(run => ({run, inset: run.panes.filter(p => p.reveal < -0.04)})).sort((a, b) => b.inset.length - a.inset.length);
  const {run, inset} = runs[Math.min(rank, runs.length - 1)];
  const ps = inset.length ? inset : run.panes;
  const sorted = [...ps].sort((a, b) => a.y - b.y || a.u - b.u);
  // a low pane near the middle of the facade: what a rider sees
  const low = sorted.filter(p => p.y <= sorted[0].y + 4);
  const mid = low.sort((a, b) => Math.abs(a.u - (run.u0 + run.u1) / 2) - Math.abs(b.u - (run.u0 + run.u1) / 2))[0];
  const [nx, nz] = run.normal, tx = -nz, tz = nx;
  const at = (u: number, y: number, s: number) => [tx * u + nx * s, y, tz * u + nz * s];
  const target = at(mid.u, mid.y, run.d);
  const a = 50 * Math.PI / 180 * flip, dist = 8;
  const dx = nx * Math.cos(a) + tx * Math.sin(a), dz = nz * Math.cos(a) + tz * Math.sin(a);
  return {eye: [target[0] + dx * dist, Math.max(1.6, mid.y - 0.5), target[2] + dz * dist], target};
}

const label = (text: string, w: number) => Buffer.from(`<svg width="${w}" height="${LABEL}"><rect width="100%" height="100%" fill="#1d232a"/><text x="8" y="21" font-family="Helvetica, Arial" font-size="16" fill="#f2efe6">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`);

async function main() {
  const rows: Buffer[] = [];
  const table: string[] = [];
  for (const id of ids) {
    const before = path.join(beforeDir!, `${id}.glb`), after = path.join(models, `${id}.glb`);
    const [rb, ra] = [measureWindowGrid(await loadMaterialSoup(before)), measureWindowGrid(await loadMaterialSoup(after))];
    // candidate poses (the three most set-in facades, from either side), in order: the first whose render is not one flat colour
    // (a pose inside a neighbouring wing or under an arcade); the most varied when all are flat
    const views = [0, 1, 2].flatMap(rank => [1, -1].map(flip => ({...poseOf(ra, flip, rank), fov: 50, width: TILE, height: TH, near: 0.1, far: 2000})));
    const shots = await renderModelsNode([{file: after}], views, {look: 'game'});
    const spread = async (png: Buffer) => (await sharp(png).stats()).channels.slice(0, 3).reduce((t, c) => t + c.stdev, 0);
    let best = -1, most = 0, mostSpread = -1;
    for (const [k, png] of shots.entries()) {
      const v = await spread(png);
      if (v > mostSpread) { most = k; mostSpread = v; }
      if (v > 60) { best = k; break; }
    }
    if (best < 0) best = most;
    const view = views[best];
    const [pb] = await renderModelsNode([{file: before}], [view], {look: 'game'});
    const pa = shots[best];
    const f = (x: number) => x.toFixed(2);
    const head = `${id}: score ${f(rb.score)} -> ${f(ra.score)}, stickers ${f(rb.stickerFrac)} -> ${f(ra.stickerFrac)}`;
    table.push(`| ${id} | ${f(rb.score)} → ${f(ra.score)} | ${f(rb.stickerFrac)} → ${f(ra.stickerFrac)} |`);
    const row = await sharp({create: {width: TILE * 2 + 6, height: TH + LABEL * 2, channels: 3, background: '#1d232a'}})
      .composite([{input: label(head, TILE * 2 + 6), top: 0, left: 0}, {input: label('before (origin/main)', TILE), top: LABEL, left: 0}, {input: label('after (set in)', TILE), top: LABEL, left: TILE + 6},
        {input: pb, top: LABEL * 2, left: 0}, {input: pa, top: LABEL * 2, left: TILE + 6}]).png().toBuffer();
    rows.push(row);
    fs.mkdirSync(path.join(path.dirname(out!), 'pairs'), {recursive: true});
    fs.writeFileSync(path.join(path.dirname(out!), 'pairs', `${id}.png`), row);
    console.log(head);
  }
  // two pairs per sheet row
  const W = (TILE * 2 + 6) * 2 + 12, RH = TH + LABEL * 2 + 8;
  const sheet = sharp({create: {width: W, height: Math.ceil(rows.length / 2) * RH, channels: 3, background: '#0f1317'}})
    .composite(rows.map((r, i) => ({input: r, top: Math.floor(i / 2) * RH, left: (i % 2) * ((TILE * 2 + 6) + 12)})));
  fs.mkdirSync(path.dirname(out!), {recursive: true});
  await sheet.png().toFile(out!);
  console.log(`| model | score | stickers |\n|---|---|---|\n${table.join('\n')}`);
  console.log(out);
}

main();
