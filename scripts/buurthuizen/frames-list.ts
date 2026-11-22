/**
 * The house:frames list for a batch of hosted community centres (lane buurthuizen-20261122), in ride-exposure order:
 * each centre whose pand the staged template extract signs, aimed (`at`) at the point on the pand's wall nearest the
 * row's point, which is the wall the sign stands on when that wall faces a street (threeBuildingMesh.ts retailFrontOn).
 *   node --import tsx scripts/buurthuizen/frames-list.ts --out=<list.json> [--from=0] [--n=40] [--no-at]
 */
import fs from 'node:fs';
import { findPands } from '../pand-reference/core.ts';
import { lngLatToRd, rdToLngLat } from '../../src/canalRecall/facade/rdNew.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const from = Number(arg('from') ?? 0), n = Number(arg('n') ?? 40);
const report = JSON.parse(fs.readFileSync('docs/reports/buurthuizen-20261122.json', 'utf8')) as { centres: Array<{ key: string; pand: string | null; displayName: string; address: string; rideRank: number }> };
const staged = JSON.parse(fs.readFileSync('data/retail-ground/shop-templates.json', 'utf8')) as { templates: string[]; buildings: Record<string, [number, number, number, string?, number?]> };
const cc = staged.templates.indexOf('communityCentre');
const hosted = report.centres.filter(c => c.pand && staged.buildings[`NL.IMBAG.Pand.${c.pand}`]?.[0] === cc).slice(from, from + n);
const fps = await findPands(hosted.map(c => `NL.IMBAG.Pand.${c.pand}`));
const list = hosted.map(c => {
  const row = staged.buildings[`NL.IMBAG.Pand.${c.pand}`], fp = fps.get(`NL.IMBAG.Pand.${c.pand}`) ?? fps.get(c.pand!);
  const entry: Record<string, unknown> = { pandId: c.pand, key: c.key, case: `${c.displayName}, ${c.address} (ride rank ${c.rideRank})` };
  if (fp && !process.argv.includes('--no-at')) {
    const p = lngLatToRd([row[1], row[2]]);
    let best: { x: number; y: number; d: number } | null = null;
    for (let i = 0; i + 1 < fp.ring.length; i++) {
      const a = fp.ring[i], b = fp.ring[i + 1], dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
      if (l < 6.25) continue;
      const t = Math.max(0.1, Math.min(0.9, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)), x = a.x + dx * t, y = a.y + dy * t, d = Math.hypot(p.x - x, p.y - y);
      if (!best || d < best.d) best = { x, y, d };
    }
    if (best) { const ll = rdToLngLat(best); entry.at = [+ll[0].toFixed(7), +ll[1].toFixed(7)]; }
  }
  return entry;
});
fs.writeFileSync(arg('out')!, JSON.stringify(list, null, 1) + '\n');
console.log(`${list.length} hosted centres from ${from} -> ${arg('out')}`);
