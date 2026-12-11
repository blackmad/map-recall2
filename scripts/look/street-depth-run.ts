/**
 * Street-depth numbers for one capture folder (lane depth-poses, 2026-12-11): reads what tests/e2e/street-depth.spec.ts
 * wrote (and street-depth-pano.ts's pano.png), builds the facade mask, and writes `<pose>/metrics.json` and `mask.png`.
 *
 *   node --import tsx scripts/look/street-depth-run.ts artifacts/depth/baseline [--vs artifacts/depth/baseline-noshadow]
 *
 * game      frame.png over the facade mask (frame-noshadow.png against bare.png, both shadowless)
 * pano      pano.png over the SAME mask: approximate (parallax, 2.44 m against 1.8 m eye, trees)
 * shadows   frame.png against frame-noshadow.png (this run's run-time switch), and against `--vs`'s frame.png (the
 *           `shadows=0` URL flag run), share of pixels that move by more than 6 luma, by region
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { depthMetrics, facadeMask, horizonRow, pixelMove, tidyMask, type Rgb } from './streetDepthMetrics.ts';
import { DEPTH_POSES } from '../perf/framePoses.ts';
import { FPS_FOV_DEG, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';

const load = async (file: string): Promise<Rgb | null> => {
  if (!fs.existsSync(file)) return null;
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength) };
};
const same = (a: Rgb, b: Rgb) => a.width === b.width && a.height === b.height;
const r2 = (v: number, d = 2) => (Number.isFinite(v) ? +v.toFixed(d) : null);
const round = (m: ReturnType<typeof depthMetrics>) => ({ facadePixels: m.facadePixels, facadeShare: r2(m.facadeShare, 3), darkest5: r2(m.darkest5), p5: r2(m.p5), spread: r2(m.spread), spreadTiles: m.spreadTiles, meanFacade: r2(m.meanFacade), meanFrame: r2(m.meanFrame) });
const rmove = (m: ReturnType<typeof pixelMove>) => ({ movedShare: r2(m.movedShare, 4), threshold: m.threshold, regions: Object.fromEntries(Object.entries(m.regions).map(([k, v]) => [k, { pixels: v.pixels, moved: v.moved, movedShareOfRegion: r2(v.movedShare, 4), shareOfFrame: r2(v.shareOfFrame, 4) }])) });

const dir = process.argv[2];
if (!dir) { console.error('usage: street-depth-run.ts <capture dir> [--vs <other capture dir>]'); process.exit(2); }
const vsAt = process.argv.indexOf('--vs'), vs = vsAt > 0 ? process.argv[vsAt + 1] : '';

for (const pose of DEPTH_POSES) {
  const d = path.join(dir, pose.name);
  const frame = await load(path.join(d, 'frame.png')), noShadow = await load(path.join(d, 'frame-noshadow.png')), bare = await load(path.join(d, 'bare.png')), pano = await load(path.join(d, 'pano.png'));
  if (!frame || !noShadow || !bare) { console.warn(`${pose.name}: no capture in ${d}`); continue; }
  const mask = tidyMask(facadeMask(noShadow, bare), frame.width, frame.height, 1);
  await sharp(Buffer.from(mask.map(v => v * 255)), { raw: { width: frame.width, height: frame.height, channels: 1 } }).png().toFile(path.join(d, 'mask.png'));
  const horizon = horizonRow(frame.height, FPS_FOV_DEG, FPS_LOOK_DOWN_DEG);
  const out: Record<string, unknown> = { pose: pose.name, size: [frame.width, frame.height], horizonRow: Math.round(horizon), game: round(depthMetrics(frame, mask)), gameNoShadow: round(depthMetrics(noShadow, mask)) };
  if (pano && same(pano, frame)) out.pano = { ...round(depthMetrics(pano, mask)), note: 'the game frame\'s facade mask laid over the panorama cut: approximate' };
  else if (pano) out.pano = { note: `pano.png is ${pano.width} x ${pano.height}, frame is ${frame.width} x ${frame.height}: not measured` };
  out.shadowsRuntime = rmove(pixelMove(frame, noShadow, mask, horizon));
  if (vs) {
    const other = await load(path.join(vs, pose.name, 'frame.png'));
    if (other && same(other, frame)) out.shadowsVsFlagRun = { against: path.join(vs, pose.name, 'frame.png'), ...rmove(pixelMove(frame, other, mask, horizon)) };
    else out.shadowsVsFlagRun = { note: `no comparable frame in ${vs}` };
  }
  const engine = path.join(d, 'engine.json');
  if (fs.existsSync(engine)) { const e = JSON.parse(fs.readFileSync(engine, 'utf8')); out.engine = { tier: e.asPlayed?.tier, notch: e.asPlayed?.notch, pixelRatio: e.asPlayed?.pixelRatio, shadows: e.asPlayed?.shadows, settled: e.settle?.settled }; }
  fs.writeFileSync(path.join(d, 'metrics.json'), JSON.stringify(out, null, 1));
  console.log(pose.name, JSON.stringify({ game: out.game, pano: out.pano, shadowsRuntime: (out.shadowsRuntime as any).movedShare }));
}
