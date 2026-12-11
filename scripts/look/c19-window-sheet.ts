/**
 * Lane C (depth round, 2026-12-11): the Node sheet of the c19 cells, flat, before any browser run.
 *
 *   node --import tsx scripts/look/c19-window-sheet.ts <out.png> [modern]
 *
 * `modern` (pass 2): BAY_STYLES.modern presets 0-3 against look/modernWindows.ts MODERN_CORRECTED, on the Lennep block's red.
 *
 * Rows: BAY_STYLES.c19 presets 5-9 (the ones `?c19Windows=1` repaints) and, for scale, 1 (the sized transom preset the
 * row records use). Columns: today's cell, the corrected cell (look/c19Windows.ts C19_CORRECTED), each an upper storey
 * over a ground storey, painted by bayTextures.ts, pulled through the atlas's calm pass (paintLookAtlas.ts calmBayLayers,
 * at the atlas's 256 px) and tinted with a red-brick swatch as the shader does (c x mix(1, tint, mask.r)), unlit.
 * Then a strip: the corrected brick-arch cell under `?brickTone` 0 / 0.5 / 1 on the red, brown and dark swatches.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, type SKRSContext2D } from '@napi-rs/canvas';
import { installNodeDom, REPO_ROOT } from '../house-preview/nodeDom.ts';

installNodeDom();
const { bayTextures, BAY_PX, STOREY_PX, GROUND_PX } = await import('../../src/canalRecall/bayTextures.ts');
const { BAY_STYLES } = await import('../../src/canalRecall/bayLook.ts');
const { C19_CORRECTED: C19, brickToneHex, presetGeometry } = await import('../../src/canalRecall/look/c19Windows.ts');
const { MODERN_CORRECTED } = await import('../../src/canalRecall/look/modernWindows.ts');
const MODERN = process.argv[3] === 'modern', ARCH = MODERN ? 'modern' : 'c19';
const C19_CORRECTED = MODERN ? MODERN_CORRECTED : C19;
const { calmBayLayers } = await import('../../src/canalRecall/look/paintLookAtlas.ts');
type Variant = Parameters<typeof bayTextures>[0];

const out = process.argv[2];
if (!out) { console.error('usage: c19-window-sheet.ts <out.png>'); process.exit(2); }
const brick = new Image(); brick.src = new URL('public/canal-drive/materials/ambientcg/Bricks057/colour.jpg', `file://${REPO_ROOT}/`).href; await brick.decode();

const S = 256;
/** One cell as the game sees it: painted, resampled to the atlas's S x S, calmed, tinted; returned at the painter's size. */
function cell(v: Variant, wallHex: string) {
  const t = bayTextures(v, brick as unknown as CanvasImageSource, 'photo');
  const sc = createCanvas(S, S), c = sc.getContext('2d');
  const grab = (src: unknown) => { c.clearRect(0, 0, S, S); c.drawImage(src as never, 0, 0, S, S); return c.getImageData(0, 0, S, S).data; };
  const colour = new Uint8Array(grab(t.colour)), m = grab(t.mask), mask = new Uint8Array(S * S * 2);
  for (let i = 0; i < S * S; i++) { mask[i * 2] = m[i * 4]; mask[i * 2 + 1] = m[i * 4 + 1]; }
  calmBayLayers(colour, mask, 1, 'photo', S);
  const tint = [1, 3, 5].map(k => parseInt(wallHex.slice(k, k + 2), 16) / 255);
  const img = c.createImageData(S, S);
  for (let i = 0; i < S * S; i++) for (let k = 0; k < 3; k++) img.data[i * 4 + k] = colour[i * 4 + k] * (1 + (tint[k] - 1) * mask[i * 2] / 255);
  for (let i = 0; i < S * S; i++) img.data[i * 4 + 3] = 255;
  c.putImageData(img, 0, 0);
  const h = v.kind === 'upper' ? STOREY_PX : GROUND_PX, back = createCanvas(BAY_PX, h);
  back.getContext('2d').drawImage(sc, 0, 0, BAY_PX, h);
  return back;
}
const RED = '#9f533a', BROWN = '#7c5740', DARK = '#694c44';
const rows = MODERN ? [0, 1, 2, 3, 8] : [1, 5, 6, 7, 8, 9];
const colW = BAY_PX, cellH = STOREY_PX + GROUND_PX, pad = 30, label = 60;
const W = pad + 2 * (colW + pad), stripH = 3 * (STOREY_PX + pad) + label;
const H = label + rows.length * (cellH + label) + (MODERN ? 0 : stripH);
const sheet = createCanvas(W, H), g = sheet.getContext('2d') as SKRSContext2D;
g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, W, H);
g.fillStyle = '#222'; g.font = '22px sans-serif';
g.fillText(`${ARCH} cells, flat, red-brick tint, unlit. Left: today. Right: ?${MODERN ? 'modernWindows' : 'c19Windows'}=1.`, pad, 36);
let y = label;
for (const i of rows) {
  const was = BAY_STYLES[ARCH][i], now = C19_CORRECTED[i] ?? was;
  for (const [col, v] of [[0, was], [1, now]] as const) {
    const x = pad + col * (colW + pad);
    g.drawImage(cell({ archetype: ARCH, kind: 'upper', ...v } as Variant, RED), x, y);
    g.drawImage(cell({ archetype: ARCH, kind: 'groundDoor', ...v } as Variant, RED), x, y + STOREY_PX);
    const geo = presetGeometry(v);
    g.fillStyle = '#222'; g.font = '17px sans-serif';
    g.fillText(`preset ${i}${col && C19_CORRECTED[i] ? ' (corrected)' : ''}: ${geo.occupancy.toFixed(2)} of bay x ${geo.heightShare.toFixed(2)} of storey, ${geo.panes} lights, frame ${geo.frameCm} cm, ${MODERN ? `${v.frameHex ?? v.frameTone ?? 'light'} frame${v.sill ? ', sill' : ''}` : geo.lintel}${geo.pale ? ', pale blocks' : ''}`, x, y + cellH + 24);
  }
  y += cellH + label;
}
if (!MODERN) {
g.fillStyle = '#222'; g.font = '20px sans-serif';
g.fillText('?brickTone 0 / 0.5 / 1 on the corrected brick-arch cell: red, brown, dark swatches (lightness kept)', pad, y + 30);
y += label;
const tw = Math.floor((W - 4 * pad) / 3), th = Math.round(tw * STOREY_PX / BAY_PX);
for (const [r, hex] of [RED, BROWN, DARK].entries()) for (const [c, s] of [0, 0.5, 1].entries()) {
  const t = brickToneHex(hex, s, ['red-brick', 'brown-brick', 'dark-brick'][r]), x = pad + c * (tw + pad), yy = y + r * (th + pad);
  g.drawImage(cell({ archetype: 'c19', kind: 'upper', ...C19[5] } as Variant, t), x, yy, tw, th);
  g.fillStyle = '#222'; g.font = '15px sans-serif'; g.fillText(`${hex} -> ${t} (s ${s})`, x, yy + th + 18);
}
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, sheet.toBuffer('image/png'));
console.log(out);
