// Glass vs wall on the strip: median RGB inside the strip's own window rects (runs x storey sill..head) vs the pier wall.
import fs from 'node:fs'; import path from 'node:path';
import {designOfIntent, frontReadings, readRaw} from '../../../scripts/block-face/lean/windowSize.ts';
const med = (v: number[][]) => [0, 1, 2].map(k => { const s = v.map(x => x[k]).sort((a, b) => a - b); return s[s.length >> 1]; });
const L = (c: number[]) => Math.round(0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]);
const hex = (c: number[]) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
for (const face of fs.readFileSync(process.argv[2], 'utf8').trim().split('\n')) {
  const dir = fs.existsSync(`artifacts/lean-faces/${face}/judged/intent.json`) ? `artifacts/lean-faces/${face}/judged` : `artifacts/lean-faces/${face}`;
  try {
    const strip = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/strip.json`, 'utf8'));
    const raw = await readRaw(`staging/block-face/${face}/strip.jpg`), ppm = strip.pixelsPerMetre, H = raw.height / ppm;
    const fc = JSON.parse(fs.readFileSync(path.join(dir, 'review', 'facade-compare.json'), 'utf8'));
    const intent = JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8'));
    const ws = frontReadings(raw, {spans: strip.spans, ppm, heightM: H, fc, intent, designOf: designOfIntent(intent)});
    const glass: number[][] = [], wall: number[][] = [];
    ws.forEach(w => {
      const i = strip.spans.findIndex((p: any) => p.pandId === w.pandId); if (i < 0 || !w.strip) return;
      const px0 = strip.spans[i].px[0], t0 = Math.max(0, (fc[i]?.fronts?.[w.front]?.t0 ?? 0) + 0.05);
      const at = (x: number, y: number) => { const X = Math.round(px0 + (t0 + x) * ppm), Y = Math.round((H - y) * ppm); if (X < strip.spans[i].px[0] || X >= strip.spans[i].px[1] || Y < 0 || Y >= raw.height) return null; const o = (Y * raw.width + X) * 3; const c = [raw.rgb[o], raw.rgb[o + 1], raw.rgb[o + 2]]; return c[0] + c[1] + c[2] < 15 ? null : c; };
      for (const s of w.strip.storeys) { if (!s || s.storey <= 0) continue;
        for (const [x0, x1] of w.strip.runsM) {
          for (let x = x0 + 0.15; x < x1 - 0.15; x += 0.05) for (let y = s.sillM + 0.15; y < s.headM - 0.15; y += 0.05) { const c = at(x, y); if (c) glass.push(c); }
          for (const x of [x0 - 0.3, x1 + 0.3]) for (let y = s.sillM; y < s.headM; y += 0.1) { const c = at(x, y); if (c) wall.push(c); }
        } }
    });
    if (glass.length < 50) { console.log(`${face}\tunread`); continue; }
    const g = med(glass), w = med(wall);
    console.log(`${face}\tglass ${hex(g)} L${L(g)}\twall ${hex(w)} L${L(w)}\t${L(g) > L(w) ? 'lighter' : 'darker'}`);
  } catch (e) { console.log(`${face}\terror ${(e as Error).message.slice(0, 80)}`); }
}
