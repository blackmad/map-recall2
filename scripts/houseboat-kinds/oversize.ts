// Review list for one-off models: houseboat outlines the generator does not draw as one
// cabin box. Arks over OVERSIZE_ARK_M2 draw as a bare pontoon (houseboats.ts); arks over
// 8 m wide are printed too, since those are where a one-off is likeliest to pay.
//   npx tsx scripts/houseboat-kinds/oversize.ts [--wide]
import fs from 'node:fs';
import { OVERSIZE_ARK_M2, houseboatFrame, houseboatReceipt, type Houseboat } from '../../src/canalRecall/houseboats.ts';
import { ringArea } from '../../src/canalRecall/houseboatShipPlan.ts';

const { boats }: { boats: Houseboat[] } = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboats.json', 'utf8'));
const rows = boats.flatMap(b => {
  const f = houseboatFrame(b);
  if (!f || b.stale) return [];
  const r = houseboatReceipt(b, f), area = Math.abs(ringArea(f.local));
  const n = b.ring.length, lng = b.ring.reduce((a, p) => a + p[0], 0) / n, lat = b.ring.reduce((a, p) => a + p[1], 0) / n;
  return [{ id: b.id, area, L: f.length, W: f.width, draw: r.draw, form: r.form, name: b.name ?? '', kind: b.kind ?? '', at: `${lat.toFixed(5)}, ${lng.toFixed(5)}` }];
});
const print = (title: string, list: typeof rows) => {
  console.log(`\n${title} (${list.length})`);
  for (const r of list.sort((a, b) => b.area - a.area)) console.log(`  ${r.id.padEnd(12)} ${r.area.toFixed(0).padStart(5)} m²  ${r.L.toFixed(1)} x ${r.W.toFixed(1)} m  ${r.draw.padEnd(8)} ${r.form.padEnd(9)} ${r.at}  ${[r.name, r.kind].filter(Boolean).join(' / ')}`);
};
print(`Bare pontoons: arks over ${OVERSIZE_ARK_M2} m², candidates for one-off models`, rows.filter(r => r.draw === 'pontoon'));
print('Other outlines over 400 m² (drawn as ships or one ark; one-off candidates)', rows.filter(r => r.area > 400 && r.draw !== 'pontoon'));
if (process.argv.includes('--wide')) print('Arks over 8 m wide (drawn as one full-width cabin)', rows.filter(r => r.draw === 'ark' && r.W > 8));
