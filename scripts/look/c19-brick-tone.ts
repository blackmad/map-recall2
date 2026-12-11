/**
 * Lane C (depth round, 2026-12-11) step 1.4: is the drawn brick more saturated or redder than the photographed brick,
 * and at which stage does it get that way?
 *
 *   node --import tsx scripts/look/c19-brick-tone.ts <pose dir> [<pose dir> ...] [--strips=<glob root>]
 *
 * Each pose dir holds street-depth's frame.png, pano.png and mask.png (scripts/look/street-depth-run.ts). For the near
 * third of each side of the street (left: x < 0.35 W, right: x > 0.65 W) under the facade mask, look/brickTone.ts
 * `measureBrickTone` (sky, leaves, glass, stone and frames dropped; brick split from joint) on the game frame and on the
 * panorama cut, reported as Lab L, C, hue. Beside them: the wall-family swatches (look/wall-families.json, measured over
 * 869 fronts, before lighting) and, with --strips, every 1860-1914 plot wall the lean-faces pipeline measured on a
 * rectified panorama strip (scripts/block-face/faces/<face>/lean.json stages.facts.plots[].wall).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { labHueChroma, measureBrickTone, type BrickTone } from '../../src/canalRecall/look/brickTone.ts';
import { cityLitShading } from '../../src/canalRecall/houseSpec/previewLight.ts';
import { PHOTO_WALL_CELL_MEAN } from '../../src/canalRecall/look/palette.ts';

const argv = process.argv.slice(2);
const dirs = argv.filter(a => !a.startsWith('--'));
const strips = argv.find(a => a.startsWith('--strips='))?.slice(9);
const fmt = (c: readonly number[]) => { const l = labHueChroma(c); return `L ${l.L.toFixed(1)} C ${l.chroma.toFixed(1)} h ${l.hue.toFixed(0)}`; };
const hex = (c: readonly number[]) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgbOfHex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

async function raw(file: string) { const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height, ch: info.channels }; }
const rows: Record<string, unknown>[] = [];
/**
 * The panorama's near walls, by hand (2880 x 1800 cut px; the game's facade mask misses them by the parallax of the 2.44 m
 * camera and reads road and cars): upper storeys of the nearest houses on each side.
 */
const PANO_BOXES: Record<string, Record<'left' | 'right', [number, number, number, number]>> = {
  'brederode-25-wsw': { left: [0, 0, 500, 619], right: [2237, 119, 2880, 619] },
  'brederode-67-wsw': { left: [0, 0, 714, 500], right: [2261, 0, 2880, 393] },
};
for (const dir of dirs) {
  const frame = await raw(path.join(dir, 'frame.png')), pano = await raw(path.join(dir, 'pano.png')), mask = await raw(path.join(dir, 'mask.png'));
  for (const side of ['left', 'right'] as const) {
    const pick = (img: typeof frame) => {
      const out: number[] = [];
      for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
        if (side === 'left' ? x > img.w * 0.35 : x < img.w * 0.65) continue;
        if (mask.data[(y * mask.w + x) * mask.ch] < 128) continue;
        const i = (y * img.w + x) * img.ch; out.push(img.data[i], img.data[i + 1], img.data[i + 2]);
      }
      return out;
    };
    const box = PANO_BOXES[path.basename(dir)]?.[side];
    const pickBox = (img: typeof frame, [x0, y0, x1, y1]: [number, number, number, number]) => {
      const out: number[] = [];
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * img.w + x) * img.ch; out.push(img.data[i], img.data[i + 1], img.data[i + 2]); }
      return out;
    };
    const g = measureBrickTone(pick(frame), 3), p = measureBrickTone(box ? pickBox(pano, box) : pick(pano), 3);
    const line = (who: string, t: BrickTone | null) => t ? `${who} ${hex(t.brick)} ${fmt(t.brick)} (wall luma ${t.wallLuma}, brick px ${t.counts.brick})` : `${who} none`;
    console.log(`${path.basename(dir)} ${side}: ${line('game', g)} | ${line('pano', p)}`);
    // Warm-pixel reading (both images, same rule): Lab hue 20-90, C > 6, L 15-80 (brick, not glass, stone, sky, leaves).
    const warm = (px: number[]) => { const lch: { L: number; chroma: number; hue: number }[] = [];
      for (let i = 0; i < px.length; i += 3) { const v = labHueChroma([px[i], px[i + 1], px[i + 2]]); if (v.hue > 20 && v.hue < 90 && v.chroma > 6 && v.L > 15 && v.L < 80) lch.push(v); }
      const m = (k: 'L' | 'chroma' | 'hue') => lch.map(v => v[k]).sort((a, b) => a - b)[Math.floor(lch.length / 2)] ?? NaN;
      return { n: lch.length, L: m('L'), chroma: m('chroma'), hue: m('hue') }; };
    const gw = warm(pick(frame)), pw = warm(box ? pickBox(pano, box) : pick(pano));
    const wl = (t: ReturnType<typeof warm>) => `L ${t.L.toFixed(1)} C ${t.chroma.toFixed(1)} h ${t.hue.toFixed(0)} C/L ${(t.chroma / t.L).toFixed(2)} (n ${t.n})`;
    console.log(`  warm pixels: game ${wl(gw)} | pano ${wl(pw)}`);
    rows.push({ pose: path.basename(dir), side, game: g && { hex: hex(g.brick), ...labHueChroma(g.brick) }, pano: p && { hex: hex(p.brick), ...labHueChroma(p.brick) } });
  }
}
const families = JSON.parse(fs.readFileSync(new URL('../../src/canalRecall/look/wall-families.json', import.meta.url), 'utf8')).swatches as Record<string, string[]>;
// The lit stage (houseSpec/softRaster.ts `lit`, the game's lit city look in Node): cell (the photo brick neutralised to
// its luma, lifted to PHOTO_WALL_CELL_MEAN) x tint x wallGain, to linear, x the rig's irradiance on a sun-facing wall
// (n.l = cos of the sun's elevation) and on a wall the sun does not reach (sky and ground only).
const light = cityLitShading('sunny', 'photo');
const litOf = (hexStr: string, sunFacing: boolean) => {
  const t = rgbOfHex(hexStr).map(v => v / 255), cell = PHOTO_WALL_CELL_MEAN / 255;
  const nl = sunFacing ? Math.cos(light.sunElevationDeg * Math.PI / 180) : 0, amb = 0.5;
  return t.map((v, k) => 255 * linearToSrgb01(Math.min(1, Math.pow(cell * v * light.wallGain, 2.2) * (light.sun[k] * nl + light.ground[k] * (1 - amb) + light.sky[k] * amb))));
};
const linearToSrgb01 = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
for (const f of ['red-brick', 'brown-brick', 'dark-brick', 'buff-brick']) {
  const med3 = (cs: number[][]) => { const lch = cs.map(labHueChroma), m = (k: 'L' | 'chroma' | 'hue') => lch.map(v => v[k]).sort((a, b) => a - b)[Math.floor(lch.length / 2)]; return `L ${m('L').toFixed(1)} C ${m('chroma').toFixed(1)} h ${m('hue').toFixed(0)} C/L ${(m('chroma') / m('L')).toFixed(2)}`; };
  console.log(`${f}: swatch ${med3(families[f].map(rgbOfHex))} | lit sun ${med3(families[f].map(h => litOf(h, true)))} | lit shade ${med3(families[f].map(h => litOf(h, false)))} (${families[f].length} swatches; wallGain ${light.wallGain.toFixed(2)})`);
}
if (strips) {
  const walls: number[][] = [];
  for (const face of fs.readdirSync(strips)) {
    const f = path.join(strips, face, 'lean.json');
    if (!fs.existsSync(f)) continue;
    let d: { stages?: { facts?: { plots?: Array<{ year?: number; wall?: string }> } } };
    try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; }
    for (const p of d.stages?.facts?.plots ?? []) if (p.year && p.year >= 1860 && p.year <= 1914 && /^#[0-9a-f]{6}$/i.test(p.wall ?? '')) walls.push(rgbOfHex(p.wall!));
  }
  const lch = walls.map(labHueChroma).filter(v => v.chroma > 4 && v.hue > 0 && v.hue < 100);
  const q = (k: 'L' | 'chroma' | 'hue', at: number) => lch.map(v => v[k]).sort((a, b) => a - b)[Math.floor((lch.length - 1) * at)];
  console.log(`strip walls 1860-1914 (warm, C>4): n ${lch.length} of ${walls.length}; L ${q('L', .25).toFixed(1)}/${q('L', .5).toFixed(1)}/${q('L', .75).toFixed(1)} C ${q('chroma', .25).toFixed(1)}/${q('chroma', .5).toFixed(1)}/${q('chroma', .75).toFixed(1)} h ${q('hue', .25).toFixed(0)}/${q('hue', .5).toFixed(0)}/${q('hue', .75).toFixed(0)} (q25/median/q75)`);
}
