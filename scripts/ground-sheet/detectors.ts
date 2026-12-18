// Screen-space detectors on the blind sheets' frames (Lane L, 2026-12-18), per place, before and after, as ratchets:
//
//   sky      sky or background showing through the ground: pixels in the lower half of a rider frame (all of an aerial
//            frame below its top tenth) within about SKY_TOL (5-bit cells) of a sky colour of the same frame (skyPalette; the aerial uses its
//            place's rider-frame sky), in px
//   plates   large untextured plates: 8 × 8 blocks of one exact colour (the textured ground never is) in the lower half
//            of a rider frame, in a run of PLATE_RUN or more blocks in a row (a slab, not a painted line), in blocks
//   shards   thin high-contrast shards: pixels 1–2 px thick whose luminance stands SHARD_DL over both neighbours across
//            them (vertical or horizontal) in the lower half of a rider frame / all of an aerial, in px
//
//   node --import tsx scripts/ground-sheet/detectors.ts --raw=artifacts/viaducts/blind-raw [--ratchet=scripts/ground-sheet/detectors.json --set=decks] [--write]
//
// The ratchet (detectors.json, per set → place → detector, the after's reading) fails a place whose after reads more
// than RATCHET_SLACK over its recorded value; --write records today's readings. Exit 1 on a ratchet failure.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

export const SKY_TOL = 10, PLATE_RUN = 4, SHARD_DL = 70, RATCHET_SLACK = 1.05, RATCHET_FLOOR = 200;
export interface Reading { sky: number; plates: number; shards: number }
type Img = { w: number; h: number; d: Buffer };

async function load(f: string): Promise<Img> {
  const { data, info } = await sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, d: data };
}
const px = (m: Img, x: number, y: number) => { const i = (y * m.w + x) * 3; return [m.d[i], m.d[i + 1], m.d[i + 2]] as const; };
const lum = (m: Img, x: number, y: number) => { const i = (y * m.w + x) * 3; return 0.299 * m.d[i] + 0.587 * m.d[i + 1] + 0.114 * m.d[i + 2]; };

/**
 * The sky's colours: the blue-grey pixels (b ≥ g ≥ r, b − r > 30) of the upper 45 % of a rider frame, quantised to 8
 * levels a channel; the pale horizon haze is the colour that shows through a hole in the ground.
 */
export function skyPalette(m: Img): [number, number, number][] {
  const seen = new Map<string, [number, number, number]>();
  for (let y = 0; y < m.h * 0.45; y += 2) for (let x = 0; x < m.w; x += 4) { const [r, g, b] = px(m, x, y); if (b >= g && g >= r && b - r > 30) seen.set(`${r >> 3},${g >> 3},${b >> 3}`, [r, g, b]); }
  return [...seen.values()];
}

/** A 32³ lookup (5 bits a channel) of the cells within SKY_TOL of a palette colour: the per-pixel test in O(1). */
function skyTable(sky: [number, number, number][]): Uint8Array {
  const t = new Uint8Array(32768), q = (v: number) => Math.max(0, Math.min(31, v >> 3));
  for (const [r, g, b] of sky) for (let i = q(r - SKY_TOL); i <= q(r + SKY_TOL); i++) for (let j = q(g - SKY_TOL); j <= q(g + SKY_TOL); j++) for (let k = q(b - SKY_TOL); k <= q(b + SKY_TOL); k++) t[(i << 10) | (j << 5) | k] = 1;
  return t;
}

export function measure(m: Img, sky: [number, number, number][], air: boolean): Reading {
  const y0 = air ? Math.floor(m.h / 10) : Math.floor(m.h / 2), table = skyTable(sky), isSkyPx = (r: number, g: number, b: number) => table[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)] === 1;
  let skyN = 0, shards = 0, plates = 0;
  for (let y = y0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const [r, g, b] = px(m, x, y);
    if (isSkyPx(r, g, b)) skyN++;
    if (x >= 2 && x < m.w - 2 && y >= 2 && y < m.h - 2) {
      const l = lum(m, x, y);
      const across = (a: number, c: number, a2: number, c2: number) => (Math.abs(l - a) > SHARD_DL && Math.abs(l - c) > SHARD_DL && Math.sign(l - a) === Math.sign(l - c)) || (Math.abs(l - a2) > SHARD_DL && Math.abs(l - c2) > SHARD_DL && Math.sign(l - a2) === Math.sign(l - c2));
      if (across(lum(m, x, y - 1), lum(m, x, y + 1), lum(m, x, y - 2), lum(m, x, y + 2)) || across(lum(m, x - 1, y), lum(m, x + 1, y), lum(m, x - 2, y), lum(m, x + 2, y))) shards++;
    }
  }
  if (!air) for (let by = Math.ceil(m.h / 2 / 8) * 8; by + 8 <= m.h; by += 8) {
    let run = 0;
    for (let bx = 0; bx + 8 <= m.w; bx += 8) {
      const [r0, g0, b0] = px(m, bx, by);
      let flat = true;
      for (let y = by; y < by + 8 && flat; y++) for (let x = bx; x < bx + 8; x++) { const [r, g, b] = px(m, x, y); if (r !== r0 || g !== g0 || b !== b0) { flat = false; break; } }
      const isSky = isSkyPx(r0, g0, b0);
      if (flat && !isSky) run++; else { if (run >= PLATE_RUN) plates += run; run = 0; }
    }
    if (run >= PLATE_RUN) plates += run;
  }
  return { sky: skyN, plates, shards };
}

/** Readings per place and side: the sum over the place's frames (each rider frame with its own sky, the aerial with the place's). */
export async function measureRaw(raw: string): Promise<Record<string, Record<'before' | 'after', Reading>>> {
  const out: Record<string, Record<'before' | 'after', Reading>> = {};
  for (const id of readdirSync(raw).filter(f => existsSync(join(raw, f, 'before-desktop-under.png')))) {
    const per = {} as Record<'before' | 'after', Reading>;
    for (const side of ['before', 'after'] as const) {
      const sum: Reading = { sky: 0, plates: 0, shards: 0 };
      const under = join(raw, id, `${side}-desktop-under.png`), placeSky = existsSync(under) ? skyPalette(await load(under)) : [];
      for (const f of readdirSync(join(raw, id)).filter(f => f.startsWith(`${side}-`) && f.endsWith('.png'))) {
        const m = await load(join(raw, id, f)), air = f.includes('-air');
        const r = measure(m, air ? placeSky : skyPalette(m), air);
        sum.sky += r.sky; sum.plates += r.plates; sum.shards += r.shards;
      }
      per[side] = sum;
    }
    out[id] = per;
  }
  return out;
}

async function main(): Promise<void> {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const raw = arg('raw') ?? 'artifacts/viaducts/blind-raw', ratchetFile = arg('ratchet') ?? 'scripts/ground-sheet/detectors.json', set = arg('set') ?? 'decks';
  const readings = await measureRaw(raw);
  const ratchet = existsSync(ratchetFile) ? JSON.parse(readFileSync(ratchetFile, 'utf8')) as Record<string, Record<string, Reading>> : {};
  const held = ratchet[set] ?? {}, problems: string[] = [];
  console.log('place: sky px / plate blocks / shard px, before -> after');
  for (const [id, r] of Object.entries(readings).sort()) {
    console.log(`  ${id}: sky ${r.before.sky} -> ${r.after.sky} · plates ${r.before.plates} -> ${r.after.plates} · shards ${r.before.shards} -> ${r.after.shards}`);
    const cap = held[id];
    if (cap) for (const k of ['sky', 'plates', 'shards'] as const) if (r.after[k] > Math.max(cap[k] * RATCHET_SLACK, cap[k] + (k === 'plates' ? 4 : RATCHET_FLOOR))) problems.push(`${id}: ${k} ${r.after[k]} over its ratchet ${cap[k]}`);
  }
  if (process.argv.includes('--write')) {
    ratchet[set] = { ...held, ...Object.fromEntries(Object.entries(readings).map(([id, r]) => [id, r.after])) };
    writeFileSync(ratchetFile, JSON.stringify(ratchet, null, 1) + '\n');
    console.log(`ratchet written: ${ratchetFile} (${set})`);
  }
  if (problems.length) { console.log(`ratchet failures:\n  ${problems.join('\n  ')}`); process.exit(1); }
}

if (process.argv[1]?.endsWith('detectors.ts')) await main();
