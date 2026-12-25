// Which streets to read for plants and benches, and the pictures to read them from (lane street-realism, 2026-12-22):
//
//   npx tsx scripts/street-life/front-sheet.ts --rank 60                  the residential streets riders pass most
//   npx tsx scripts/street-life/front-sheet.ts --street "Tuinstraat" [--every 12] [--passes 3] [--out dir]
//
// The sheet shows both sides of a street, where routes pass and a front stands near, from every ~12 m, newest panorama first, with the compass bearing under each
// picture: what is read goes into front-greens/<street>.json as [bearing, model, options] (build-front-greens.ts).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { sampleRoutes } from '../building-recipes/ride-visibility.ts';
import { captureYear, listPanosNear, panoramaThumbnailUrl } from '../panoramas/pick.ts';
import { castWall } from '../../src/canalRecall/frontGreens/extract.ts';
import { toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { wallsAt } from './walls.ts';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';

type P2 = [number, number];
interface Street { name: string; highway: string; path: P2[]; paths?: P2[][] }
const argOf = (n: string, d = '') => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const segments = JSON.parse(readFileSync('public/data/extracts/amsterdam/streets-routing.json', 'utf8')) as Street[];
/** One entry a name: the routing file cuts a street into several. */
const byName = new Map<string, Street>();
for (const s of segments) if (s.name) { const t = byName.get(s.name); if (t) t.paths!.push(...(s.paths ?? [s.path])); else byName.set(s.name, { ...s, paths: [...(s.paths ?? [s.path])] }); }
const streets = [...byName.values()];
/** A street's lines in RD metres with their [lng, lat]. */
const linesOf = (s: Street) => (s.paths ?? [s.path]).map(l => l.map(p => ({ ll: [p[1], p[0]] as P2, rd: lngLatToRd([p[1], p[0]]) as unknown as { x: number; y: number } })));

/** How many of 1,500 sampled routes pass each 5 m square; kept, because the sampling takes a minute. */
function passes(): Map<string, number> {
  const kept = 'artifacts/street-life/route-passes.json';
  if (existsSync(kept)) return new Map(JSON.parse(readFileSync(kept, 'utf8')) as [string, number][]);
  const at = new Map(sampleRoutes(1500, 7).samples.map(s => [`${Math.round(s.x / 5)},${Math.round(s.y / 5)}`, s.passes] as const));
  writeFileSync(kept, JSON.stringify([...at]));
  return at;
}
/** Metres to the house front on a side of a panorama; null without one within 14 m. */
const front = (at: P2, bearing: number) => { const t = bearing * Math.PI / 180; return castWall(toLocal(at[0], at[1]) as P2, [Math.sin(t), Math.cos(t)], wallsAt(at[0], at[1]), 14); };

if (process.argv.includes('--rank')) {
  const at = passes();
  const rows = streets.filter(s => s.name && ['residential', 'living_street', 'unclassified', 'tertiary'].includes(s.highway)).map(s => {
    let metres = 0, ridden = 0; const seen = new Set<string>();
    for (const l of linesOf(s)) for (let i = 1; i < l.length; i++) {
      const a = l[i - 1].rd, b = l[i].rd, d = Math.hypot(b.x - a.x, b.y - a.y); metres += d;
      for (let t = 0; t < d; t += 5) { const k = `${Math.round((a.x + (b.x - a.x) * t / d) / 5)},${Math.round((a.y + (b.y - a.y) * t / d) / 5)}`; if (!seen.has(k)) { seen.add(k); ridden += (at.get(k) ?? 0) * 5; } }
    }
    return { name: s.name, highway: s.highway, metres: Math.round(metres), passes: metres ? ridden / metres : 0 };
  }).filter(r => r.metres > 80 && r.metres < 4000).sort((a, b) => b.passes - a.passes);
  for (const r of rows.slice(0, Number(argOf('--rank', '40')))) console.log(r.passes.toFixed(1).padStart(6), String(r.metres).padStart(5), r.highway.padEnd(14), r.name);
} else {
  const name = argOf('--street'), every = Number(argOf('--every', '12')), slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), OUT = argOf('--out', `artifacts/street-life/front-sheets/${slug}`);
  mkdirSync(OUT, { recursive: true });
  const ridden = passes(), least = Number(argOf('--passes', '3'));
  const street = streets.find(s => s.name === name); if (!street) throw new Error(`no street ${name}`);
  const picked: { id: string; at: P2; rd: { x: number; y: number }; along: number }[] = [];
  for (const l of linesOf(street)) for (let i = 1, carry = 0; i < l.length; i++) {
    const a = l[i - 1], b = l[i], d = Math.hypot(b.rd.x - a.rd.x, b.rd.y - a.rd.y);
    for (let t = every / 2 - carry; t < d; t += every) {
      const ll: P2 = [a.ll[0] + (b.ll[0] - a.ll[0]) * t / d, a.ll[1] + (b.ll[1] - a.ll[1]) * t / d], here = { x: a.rd.x + (b.rd.x - a.rd.x) * t / d, y: a.rd.y + (b.rd.y - a.rd.y) * t / d };
      let pass = 0; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) pass = Math.max(pass, ridden.get(`${Math.round(here.x / 5) + u},${Math.round(here.y / 5) + v}`) ?? 0);
      if (pass < least) continue;
      if (picked.some(p => Math.hypot(p.rd.x - here.x, p.rd.y - here.y) < every * 0.75)) continue;
      const near = (await listPanosNear(ll, 9).catch(() => [])).map((p: any) => ({ p, rd: lngLatToRd([p.geometry.coordinates[0], p.geometry.coordinates[1]]) as unknown as { x: number; y: number } }))
        .map(q => ({ ...q, d: Math.hypot(q.rd.x - here.x, q.rd.y - here.y), y: captureYear(q.p) ?? 0 })).filter(q => q.d < 9 && q.y >= 2023);
      const newest = Math.max(...near.map(q => q.y)), best = near.filter(q => q.y === newest).sort((p, q) => p.d - q.d)[0];
      if (!best || picked.some(p => p.id === best.p.pano_id || Math.hypot(p.rd.x - best.rd.x, p.rd.y - best.rd.y) < every * 0.6)) continue;
      picked.push({ id: best.p.pano_id, at: [best.p.geometry.coordinates[0], best.p.geometry.coordinates[1]], rd: best.rd, along: Math.atan2(b.rd.x - a.rd.x, b.rd.y - a.rd.y) * 180 / Math.PI });
    }
    carry = 0;
  }
  // Two views a panorama, 90 degrees of each side from the upper windows down to the pavement. The service's picture is
  // equal-angle (measured: 20 degrees of turn is 200 of 900 px anywhere in it), so the bearings are evenly spaced.
  const W = 900, FOV = 90, H = 600, TOP = 300, views: Buffer[] = [];
  for (const [n, p] of picked.entries()) for (const side of [-90, 90]) {
    const heading = Math.round(((p.along + side) % 360 + 360) % 360);
    if (![-30, 0, 30].some(d => front(p.at, heading + d))) continue;
    const file = `${OUT}/${p.id}-${heading}-sq.jpg`;
    if (!existsSync(file)) {
      const res = await fetch(panoramaThumbnailUrl(p.id, { heading, width: W, aspect: 1, fov: FOV })).catch(() => null);
      if (!res?.ok) { console.log(`no picture: ${p.id}`); continue; }
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    }
    let ticks = ''; for (let g = Math.ceil((heading - 45) / 5) * 5; g <= heading + 45; g += 5) { const x = ((g - heading) / FOV + 0.5) * W; ticks += `<path d="M${x} ${H - 18}v-${g % 10 ? 7 : 14}" stroke="#ff0" stroke-width="2"/>${g % 10 ? '' : `<text x="${x}" y="${H - 3}" text-anchor="middle">${(g + 360) % 360}</text>`}`; }
    const label = `<svg width="${W}" height="${H}"><rect y="${H - 18}" width="${W}" height="18" fill="#000"/><g font-family="sans-serif" font-size="15" fill="#ff0">${ticks}<rect width="66" height="24" fill="#000"/><text x="6" y="18">${n}${side < 0 ? 'L' : 'R'}</text></g></svg>`;
    views.push(await sharp(file).resize(W, W, { fit: 'fill' }).extract({ left: 0, top: TOP, width: W, height: H }).composite([{ input: Buffer.from(label) }]).jpeg({ quality: 88 }).toBuffer());
  }
  const PER = 8;
  for (let s = 0; s < views.length; s += PER) {
    const part = views.slice(s, s + PER);
    await sharp({ create: { width: 2 * W, height: Math.ceil(part.length / 2) * H, channels: 3, background: '#222' } }).composite(part.map((input, i) => ({ input, left: i % 2 * W, top: (i >> 1) * H }))).jpeg({ quality: 88 }).toFile(`${OUT}/sheet-${s / PER}.jpg`);
  }
  writeFileSync(`${OUT}/panos.json`, JSON.stringify(picked.map(p => ({ id: p.id, at: p.at }))));
  console.log(name, picked.length, 'panoramas', Math.ceil(views.length / PER), 'sheets in', OUT);
}
