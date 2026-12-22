// Turns the notes taken from front-sheet.ts pictures into a reading that build-front-greens.ts takes:
//
//   npx tsx scripts/street-life/front-notes.ts --notes notes.txt --panos <sheet dir>/panos.json --street "X" --read "2026-12-22, by eye, ..."
//
// A line of notes is `<panorama number> <bearing> <model> [scale] [d=<metres>] [t=<turn>]; ...`. A thing seen from two
// panoramas is kept once, from the nearer one. A thing whose wall is over 16 m away is dropped: the bearing missed its front.
// A hedge is a stretch: `r-60~r24 hedge h=1.2 d=2.6` runs on the right-hand side from 60 degrees before to 24 past square to
// the street (`l` for the left), 1.2 m high, 2.6 m from the camera. front-wide.ts draws the pictures with that ruler.
import { readFileSync, writeFileSync } from 'node:fs';
import { castWall } from '../../src/canalRecall/frontGreens/extract.ts';
import { GREEN_MODEL_IDS, type GreenModelId } from '../../src/canalRecall/frontGreens/models.ts';
import { toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { wallsAt } from './walls.ts';

type P2 = [number, number];
const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); if (i < 0) throw new Error(`--${n} is missing`); return process.argv[i + 1]; };
const FAR_M = 16;
/** How close two readings of one kind must stand to be the same thing: wide shrubs are read less exactly than a pot. */
const SAME_M: Record<string, number> = { shrub: 2.2, climber: 1.6, bench: 1.8, pot: 1.2, hedge: 0.7 };
/** Length of the hedge model at its own size. */
const HEDGE_M = 2.04;
const kind = (m: string) => /^(shrub|climber|bench|pot)/.exec(m)?.[1] ?? m;

const panos = JSON.parse(readFileSync(arg('panos'), 'utf8')) as { id: string; at: P2 }[], street = arg('street');
interface Item { pano: number; bearing: number; model: GreenModelId; opt: { dist?: number; turn?: number; scale?: number; face?: number }; at: P2; far: number }
const items: Item[] = []; let far = 0, twins = 0;
for (const line of readFileSync(arg('notes'), 'utf8').split('\n')) {
  const m = /^(\d+)\s+(.+)$/.exec(line.trim()); if (!m) continue;
  const p = panos[+m[1]]; if (!p) throw new Error(`no panorama ${m[1]}`);
  const from = toLocal(p.at[0], p.at[1]) as P2, walls = wallsAt(p.at[0], p.at[1]);
  const before = toLocal(...panos[Math.max(0, +m[1] - 1)].at) as P2, after = toLocal(...panos[Math.min(panos.length - 1, +m[1] + 1)].at) as P2, along = Math.atan2(after[0] - before[0], after[1] - before[1]);
  for (const part of m[2].split(';').map(s => s.trim()).filter(Boolean)) {
    const run = /^([lr])(-?\d+)~[lr](-?\d+)\s+hedge\s+h=([\d.]+)\s+d=([\d.]+)$/.exec(part);
    if (run) {
      const square = along + (run[1] === 'r' ? 1 : -1) * Math.PI / 2, [x0, x1] = [+run[2], +run[3]].map(g => Math.tan(g * Math.PI / 180) * +run[5]), scale = +(+run[4] / 1.2).toFixed(2), n = Math.max(1, Math.round((x1 - x0) / (HEDGE_M * scale)));
      for (let k = 0; k < n; k++) {
        const x = x0 + (x1 - x0) * (k + 0.5) / n, a = square + Math.atan2(x, +run[5]), dist = Math.hypot(x, +run[5]), deg = (r: number) => ((r * 180 / Math.PI) % 360 + 360) % 360;
        items.push({ pano: +m[1], bearing: +deg(a).toFixed(1), model: 'hedge', opt: { dist: +dist.toFixed(2), scale, face: Math.round(deg(square + Math.PI)) % 360 }, at: [from[0] + Math.sin(a) * dist, from[1] + Math.cos(a) * dist], far: dist });
      }
      continue;
    }
    const [b, model, ...rest] = part.split(/\s+/) as [string, GreenModelId, ...string[]], bearing = +b, opt: Item['opt'] = {};
    if (!GREEN_MODEL_IDS.includes(model) || !Number.isFinite(bearing)) throw new Error(`panorama ${m[1]}: cannot read "${part}"`);
    for (const r of rest) { if (r.startsWith('d=')) opt.dist = +r.slice(2); else if (r.startsWith('t=')) opt.turn = +r.slice(2); else if (+r !== 1) opt.scale = +r; }
    const t = bearing * Math.PI / 180, dir: P2 = [Math.sin(t), Math.cos(t)], wall = castWall(from, dir, walls), d = opt.dist ?? wall?.dist ?? Infinity;
    if (d > FAR_M) { far++; continue; }
    items.push({ pano: +m[1], bearing, model, opt, at: [from[0] + dir[0] * d, from[1] + dir[1] * d], far: d });
  }
}
const kept: Item[] = [];
for (const i of [...items].sort((a, b) => a.far - b.far)) {
  if (kept.some(k => k.pano !== i.pano && kind(k.model) === kind(i.model) && Math.hypot(k.at[0] - i.at[0], k.at[1] - i.at[1]) < (SAME_M[kind(i.model)] ?? 1.5))) { twins++; continue; }
  kept.push(i);
}
const file = `scripts/street-life/front-greens/${street.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')}.json`;
const rows = panos.map((p, n) => ({ p, it: kept.filter(k => k.pano === n).sort((a, b) => a.bearing - b.bearing) })).filter(r => r.it.length);
writeFileSync(file, `{"street": ${JSON.stringify(street)}, "read": ${JSON.stringify(arg('read'))}, "panos": [\n${rows.map(r =>
  ` {"id": ${JSON.stringify(r.p.id)}, "at": [${r.p.at.map(v => +v.toFixed(7)).join(', ')}], "items": [\n${r.it.map(i => `  ${JSON.stringify([i.bearing, i.model, ...(Object.keys(i.opt).length ? [i.opt] : [])])}`).join(',\n')}\n ]}`).join(',\n')}\n]}\n`);
console.log(`${file}: ${kept.length} kept, ${twins} seen twice, ${far} too far or no wall`);
