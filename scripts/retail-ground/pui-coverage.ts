/**
 * Pui paint coverage per shopping street (lane shop-host-fit): of the template pands whose shop point stands within
 * REACH_M of a named street, how many carry a measured pui paint (data/retail-ground/pui-paint.json `buildings`),
 * were tried and skipped (`skipped`, with the reason), or were never measured. Prints a table and, with --ids, the
 * pands to hand to measure-pui.ts --only= (the never-measured ones plus those skipped because a panorama failed to
 * load, a transient miss).
 *   node --import tsx scripts/retail-ground/pui-coverage.ts [--streets="Kalverstraat,Leidsestraat"] [--ids=<file>]
 */
import fs from 'node:fs';
import { local, namedSegs } from './city.ts';

export const TOP_SHOPPING = ['Kalverstraat', 'Leidsestraat', 'Haarlemmerdijk', 'Utrechtsestraat', 'Ferdinand Bolstraat', 'Jan Pieter Heijestraat', 'Kinkerstraat', 'De Clercqstraat', 'Nieuwendijk', 'Damstraat'];
const REACH_M = 25;
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const streets = arg('streets')?.split(',').map(s => s.trim()) ?? TOP_SHOPPING;
const ext = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')) as { buildings: Record<string, [number, number, number]> };
const pui = JSON.parse(fs.readFileSync('data/retail-ground/pui-paint.json', 'utf8')) as { buildings: Record<string, { cls: string }>; skipped: Record<string, string> };
const segs = namedSegs.filter(s => streets.includes(s.name));
const streetOf = (lng: number, lat: number) => {
  const [x, y] = local(lng, lat); let best: { name: string; d: number } | null = null;
  for (const s of segs) {
    const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (y - s.y0) * dy) / L2));
    const d = Math.hypot(x - s.x0 - t * dx, y - s.y0 - t * dy);
    if (d <= REACH_M && (!best || d < best.d)) best = { name: s.name, d };
  }
  return best?.name;
};
const rows: Record<string, { pands: number; measured: number; pale: number; colour: number; dark: number; skipped: number; never: number }> = {};
const todo: string[] = [];
for (const [id, r] of Object.entries(ext.buildings)) {
  const st = streetOf(r[1], r[2]); if (!st) continue;
  const row = rows[st] ??= { pands: 0, measured: 0, pale: 0, colour: 0, dark: 0, skipped: 0, never: 0 };
  row.pands++;
  const m = pui.buildings[id], sk = pui.skipped[id];
  if (m) { row.measured++; if (m.cls === 'pale' || m.cls === 'colour' || m.cls === 'dark') row[m.cls]++; }
  else if (sk) { row.skipped++; if (/did not load/.test(sk)) todo.push(id); }
  else { row.never++; todo.push(id); }
}
const total = Object.values(rows).reduce((a, r) => ({ pands: a.pands + r.pands, measured: a.measured + r.measured, skipped: a.skipped + r.skipped, never: a.never + r.never }), { pands: 0, measured: 0, skipped: 0, never: 0 });
for (const s of streets) { const r = rows[s]; if (r) console.log(`${s.padEnd(24)} ${String(r.pands).padStart(4)} pands  measured ${String(r.measured).padStart(3)} (pale ${r.pale}, colour ${r.colour}, dark ${r.dark})  skipped ${r.skipped}  never ${r.never}`); }
console.log(`total ${total.pands} pands: measured ${total.measured} (${(100 * total.measured / total.pands).toFixed(0)} %), skipped ${total.skipped}, never ${total.never}; to measure ${todo.length}`);
if (arg('ids')) fs.writeFileSync(arg('ids')!, todo.join(','));
