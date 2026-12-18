// Lane storefront-20261217 (feedback triage 2026-12-17, lane 1, class c: ddb99b55, 496de6ec, 1bf13ccb, e52afef2,
// f823b322 "way too many black/dark storefronts"): the frame and fascia tones the template fronts draw, against the pui
// paint read off street panoramas (data/retail-ground/pui-paint.json, scripts/retail-ground/measure-pui.ts).
//   npx tsx scripts/storefronts/front-tone-census.ts [--json=out.json]
import fs from 'node:fs';
import path from 'node:path';
import { TEMPLATE_LOOKS } from '../../src/canalRecall/retailTemplates.js';
import { DEFAULT_FRAME_HEX, frontToneClass, frontToneOn, lightnessL, measuredDefaultFrame } from '../../src/canalRecall/frontTone.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const st = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/extracts/amsterdam/shop-templates.json'), 'utf8')) as { templates: string[]; buildings: Record<string, [number, ...unknown[]]>; paint?: Record<string, string> };
const pui = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/retail-ground/pui-paint.json'), 'utf8')) as { buildings: Record<string, { paint: string; hex: string; cls: string }> };
const tally = () => ({ dark: 0, pale: 0, colour: 0 });
const measured = tally(), drawnMeasured = tally(), drawnUnmeasured = tally(), byTemplate: Record<string, { n: number; frame: string; cls: string; L: number }> = {};
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const frameL: number[] = [], paintL: number[] = [];
for (const [id, row] of Object.entries(st.buildings)) {
  const t = st.templates[row[0] as number], look = (TEMPLATE_LOOKS as Record<string, { frame?: string; fascia?: string }>)[t];
  if (!look) continue;
  const chain = ['ah', 'jumbo', 'dirk', 'etos', 'hema'].includes(t);
  const frame = look.frame ?? (frontToneOn() && !chain ? measuredDefaultFrame(id) : DEFAULT_FRAME_HEX), read = pui.buildings[id];
  const drawn = st.paint?.[id] ?? frame;
  (byTemplate[t] ??= { n: 0, frame, cls: frontToneClass(frame), L: +lightnessL(frame).toFixed(1) }).n++;
  if (read) { measured[read.cls as 'dark']++; drawnMeasured[frontToneClass(drawn)]++; paintL.push(lightnessL(read.paint)); }
  else { drawnUnmeasured[frontToneClass(drawn)]++; frameL.push(lightnessL(drawn)); }
}
const share = (t: ReturnType<typeof tally>) => { const n = t.dark + t.pale + t.colour; return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, `${v} (${Math.round(100 * v / Math.max(1, n))} %)`])); };
const out = {
  measured: { n: measured.dark + measured.pale + measured.colour, panorama: share(measured), drawn: share(drawnMeasured), paintMedianL: +median(paintL).toFixed(1) },
  unmeasured: { n: frameL.length, drawn: share(drawnUnmeasured), frameMedianL: +median(frameL).toFixed(1) },
  templates: Object.fromEntries(Object.entries(byTemplate).sort((a, b) => b[1].n - a[1].n)),
};
console.log(JSON.stringify({ measured: out.measured, unmeasured: out.unmeasured }, null, 1));
const json = process.argv.find(a => a.startsWith('--json='))?.slice(7);
if (json) fs.writeFileSync(json, JSON.stringify(out, null, 1));
