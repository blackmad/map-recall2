// City glass (lane city-glass-20261202): glass against wall on ordinary rows, per district and build era.
// Same sampling as artifacts/face-r4/tools/glassmeasure.mts (median RGB inside the window runs, sill+0.15..head-0.15,
// run edges inset 0.15 m, against the pier wall 0.3 m outside each run), but the window runs come from the strip itself
// (measureFacade cluster mask + stripWindows, white frames counted) on BAG/3DBAG storey bands, so it reads faces that have
// no authored intent. Raw strip RGB (summarize.ts reads it raw, or with the 2025 rig's cast correction). Results and the
// decision: look/cityGlass.ts. The strips are the ring survey's (staging/block-face/<face>/strip.jpg of that checkout).
//   node --import tsx scripts/city-glass/measure.ts <survey checkout> scripts/city-glass/districts.json > spans.tsv
import fs from 'node:fs'; import path from 'node:path';
import {readRaw, spanGrid, WINDOW_FRAMES} from '../block-face/lean/windowSize.ts';
import {storeyBands, stripWindows} from '../../src/canalRecall/blockFace/lean/windowSize.ts';
const root = process.argv[2], groups: Record<string, string[]> = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const MAX = Number(process.env.MAX_FACES ?? 40);
const med = (v: number[][]) => [0, 1, 2].map(k => { const s = v.map(x => x[k]).sort((a, b) => a - b); return s[s.length >> 1]; });
const faces = fs.readdirSync(path.join(root, 'staging/block-face'));
console.log(['district', 'face', 'pand', 'year', 'storeys', 'runs', 'nGlass', 'nWall', 'glass', 'wall'].join('\t'));
for (const [district, prefixes] of Object.entries(groups)) {
  const list = faces.filter(f => prefixes.some(p => f.replace(/-[0-9].*$/, '') === p)).slice(0, MAX);
  for (const face of list) {
    try {
      const sj = path.join(root, 'scripts/block-face/faces', face, 'strip.json');
      if (!fs.existsSync(sj)) continue;
      const strip = JSON.parse(fs.readFileSync(sj, 'utf8'));
      const raw = await readRaw(path.join(root, strip.image)), ppm = strip.pixelsPerMetre, H = raw.height / ppm;
      for (const span of strip.spans) {
        const pd = path.join(root, 'scripts/block-face/faces', face, 'pands', span.pandId);
        if (!fs.existsSync(path.join(pd, 'facts.json'))) continue;
        const facts = JSON.parse(fs.readFileSync(path.join(pd, 'facts.json'), 'utf8'));
        const a = facts.attributes ?? {}, eaves = Number(facts.heights?.eavesM ?? a.b3_h_dak_50p - a.b3_h_maaiveld);
        let year = NaN; try { year = Number(/"oorspronkelijkbouwjaar":(\d+)/.exec(fs.readFileSync(path.join(pd, '3dbag.json'), 'utf8'))?.[1]); } catch {}
        const n = Math.max(2, Math.round(Number(a.b3_bouwlagen) || eaves / 3.1));
        if (!(eaves > 5) || span.px[1] - span.px[0] < 3.5 * ppm) continue;
        const sh = eaves / n, heights = Array.from({length: n}, () => sh);
        const bands = storeyBands(heights, 1);
        const g = spanGrid(raw, span.px, ppm, H, bands, true);
        if (!g) continue;
        const w = stripWindows({...g, bands, minColumnShare: WINDOW_FRAMES.columnShare});
        if (!w || !w.runsM.length) continue;
        const at = (x: number, y: number) => { const X = Math.round(span.px[0] + x * ppm), Y = Math.round((H - y) * ppm); if (X < span.px[0] || X >= span.px[1] || Y < 0 || Y >= raw.height) return null; const o = (Y * raw.width + X) * 3; const c = [raw.rgb[o], raw.rgb[o + 1], raw.rgb[o + 2]]; return c[0] + c[1] + c[2] < 15 ? null : c; };
        const glass: number[][] = [], wall: number[][] = [];
        for (const s of w.storeys) { if (!s || s.storey <= 0 || !(s.headM - s.sillM > 0.6)) continue;
          for (const [x0, x1] of w.runsM) {
            for (let x = x0 + 0.15; x < x1 - 0.15; x += 0.05) for (let y = s.sillM + 0.15; y < s.headM - 0.15; y += 0.05) { const c = at(x, y); if (c) glass.push(c); }
            for (const x of [x0 - 0.3, x1 + 0.3]) for (let y = s.sillM; y < s.headM; y += 0.1) { const c = at(x, y); if (c) wall.push(c); }
          } }
        if (glass.length < 50 || wall.length < 20) continue;
        console.log([district, face, span.pandId, year, n, w.runsM.length, glass.length, wall.length, med(glass).join(','), med(wall).join(',')].join('\t'));
      }
    } catch (e) { console.error(face, (e as Error).message.slice(0, 100)); }
  }
}
