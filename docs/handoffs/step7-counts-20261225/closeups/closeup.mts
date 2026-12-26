// Close-up of the drawn ground at a spot: survey | drawn | height, 8 px per metre over 30 x 30 m, plus a 1 m grid of the top layer and its height.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
const R = process.env.REPO!;
const { GroundStore, toLocal } = await import(`${R}/src/canalRecall/ownGround/groundStore.ts`);
const { buildCell, GROUND_LAYERS } = await import(`${R}/src/canalRecall/ownGround/groundCell.ts`);
const { drawnRaster, surveyRaster, picture, SURVEY_CLASSES, LAYER_CLASS } = await import(`${R}/src/canalRecall/ownGround/groundSurvey.ts`);
const { default: sharp } = await import(`${R}/node_modules/sharp/dist/index.mjs`);
const ROOT = join(R, 'public/data/extracts/amsterdam');
const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const out = process.argv[2], spots = process.argv.slice(3).map(s => s.split(','));
mkdirSync(out, { recursive: true });
const HALF = 15, RES = 0.125, cells = new Map<string, any>();
for (const [la, ln, forced] of spots) {
  const lat = +la, lng = +ln, [x, y] = toLocal(lng, lat), key = forced ?? `${Math.floor(x / 1000)}_${Math.floor(y / 1000)}`;
  const store = new GroundStore(read, { parks: true, roads: true, rails: true }); await store.init();
  const input = await store.cellInput(key, 0), cell = cells.get(key) ?? buildCell(input); cells.set(key, cell);
  const r = { x0: x - HALF, y0: y - HALF, res: RES, w: 2 * HALF / RES, h: 2 * HALF / RES };
  const s = surveyRaster(input, r), d = drawnRaster(cell, r);
  if (process.env.NEIGHBOURS) {
    const keys = new Set<string>(); for (const [dx, dy] of [[-HALF, -HALF], [HALF, -HALF], [-HALF, HALF], [HALF, HALF]]) keys.add(`${Math.floor((x + dx) / 1000)}_${Math.floor((y + dy) / 1000)}`);
    keys.delete(key);
    for (const nk of keys) {
      const nc = cells.get(nk) ?? buildCell(await store.cellInput(nk, 0)); cells.set(nk, nc);
      const nd = drawnRaster(nc, r);
      for (let k = 0; k < d.z.length; k++) if (nd.z[k] === nd.z[k] && !(d.z[k] >= nd.z[k] - 0.02)) { d.z[k] = nd.z[k]; d.layer[k] = nd.layer[k]; }
    }
  }
  let lo = Infinity, hi = -Infinity; for (const v of d.z) if (v === v) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const hp = new Uint8Array(r.w * r.h * 3);
  for (let k = 0; k < r.w * r.h; k++) { const v = d.z[k]; const g = v === v ? Math.round(30 + 225 * (v - lo) / (hi - lo || 1)) : 0; hp[3 * k] = g; hp[3 * k + 1] = g; hp[3 * k + 2] = v === v ? g : 120; }
  const drawnCls = new Uint8Array(r.w * r.h).fill(255);
  for (let k = 0; k < drawnCls.length; k++) { const l = d.layer[k]; const c = l === 255 ? undefined : LAYER_CLASS[GROUND_LAYERS[l]]; drawnCls[k] = SURVEY_CLASSES.indexOf(c ?? 'none'); }
  const panels = [picture(r, s.cls.map((v: number) => v === 255 ? SURVEY_CLASSES.indexOf('none') : v)), picture(r, drawnCls), hp];
  // picture() rows run south to north; flip for north up.
  const flip = (p: Uint8Array) => { const q = new Uint8Array(p.length), row = r.w * 3; for (let j = 0; j < r.h; j++) q.set(p.subarray(j * row, (j + 1) * row), (r.h - 1 - j) * row); return q; };
  const name = `${key}_${lat.toFixed(6)}_${lng.toFixed(6)}`, gap = 8;
  await sharp({ create: { width: r.w * 3 + gap * 2, height: r.h, channels: 3, background: '#fff' } })
    .composite(panels.map((p, i) => ({ input: Buffer.from(i === 2 ? flip(p) : p), raw: { width: r.w, height: r.h, channels: 3 as const }, left: i * (r.w + gap), top: 0 }))).png().toFile(join(out, `${name}.png`));
  const lines = [`${name}: 30 x 30 m, north up, 1 m grid, rows north to south; cell value = top drawn layer @ height m (scene), survey class in []. Height panel: ${lo.toFixed(2)} (dark) to ${hi.toFixed(2)} (light), blue-grey = nothing drawn.`];
  for (let gy = 2 * HALF - 1; gy >= 0; gy--) {
    const row: string[] = [];
    for (let gx = 0; gx < 2 * HALF; gx++) { const k = Math.floor((gy + 0.5) / RES) * r.w + Math.floor((gx + 0.5) / RES), l = d.layer[k]; row.push(`${l === 255 ? '-' : GROUND_LAYERS[l]}@${d.z[k] === d.z[k] ? d.z[k].toFixed(2) : '-'}[${SURVEY_CLASSES[s.cls[k]] ?? '-'}]`); }
    lines.push(`y+${(gy - HALF + 0.5).toFixed(1)}: ${row.join(' ')}`);
  }
  writeFileSync(join(out, `${name}.txt`), lines.join('\n') + '\n');
  console.log(name);
}
