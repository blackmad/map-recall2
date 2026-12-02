/**
 * Lean faces Round E 2, the roofline read (src/canalRecall/blockFace/lean/rooflineRead.ts): one sonnet call per face over
 * roofline crops (the strip from 3 m under the lowest cornice to its top, three plots an image) with a height ruler
 * (metres over the pavement) and an x ruler (metres along the strip from its left edge), returning the ordered inventory
 * of every element above the cornice. Cached by the model-call layer; subscription only (`claude -p`, no API key).
 * Also the I/O of the roofline claim: the strip's skyline per plot with its abstaining columns (blown, leafy, clipped).
 *
 *   node --import tsx scripts/block-face/lean/roofline-read.ts --face=<id> --dir=<run dir: report.json> [--ledger-face=<id>]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {CREST_READ_SCHEMA, CREST_READ_SYSTEM, mergeCrests, normaliseRead1, type CrestReadCrown, ROOFLINE_CLAIM, ROOFLINE_READ_SCHEMA, ROOFLINE_READ_SYSTEM, ROOFLINE_READ1_SCHEMA, ROOFLINE_READ1_SYSTEM, rooflineReadPrompt, skylineBumps, unclaimedBumps, type RooflineRead, type SkylineBump} from '../../../src/canalRecall/blockFace/lean/rooflineRead.ts';
import {modelCall, type Usage} from '../../lib/modelCall.ts';
import {readRaw, type Raw} from './windowSize.ts';
import {skyline, SKYLINE} from './skyline.ts';

const BG = {r: 31, g: 35, b: 40};
/** The crop starts this far (m) under the lowest cornice. */
export const ROOFLINE_BELOW_M = 3;

export interface RooflineStrip { image: string; pixelsPerMetre: number; width: number; height: number; spans: {pandId: string; px: [number, number]}[] }

/** One ruler crop of the strip: x [a, b) px, heights [lowM, highM], scaled by k; plot lines and labels. */
async function rulerCrop(strip: RooflineStrip, a: number, b: number, lowM: number, highM: number, k: number, file: string): Promise<void> {
  const {width: W, height: H, pixelsPerMetre: ppm} = strip, margin = 64, label = 56;
  const top = Math.max(0, Math.round(H - highM * ppm)), cropH = Math.round(H - lowM * ppm) - top, outH = Math.round(cropH * k), w = Math.round((b - a) * k), total = w + margin * 2;
  const img = await sharp(await sharp(strip.image).resize(W, H, {fit: 'fill'}).png().toBuffer()).extract({left: a, top, width: b - a, height: cropH}).resize(w, outH).png().toBuffer();
  let svg = `<svg width="${total}" height="${outH + label}" xmlns="http://www.w3.org/2000/svg">`;
  for (let m = Math.ceil(lowM * 4) / 4; m <= highM + 1e-6; m += 0.25) {
    const y = label + (H - m * ppm - top) * k;
    if (y < label + 4 || y > label + outH) continue;
    const whole = Math.abs(m - Math.round(m)) < 1e-6, half = Math.abs(m * 2 - Math.round(m * 2)) < 1e-6;
    svg += `<line x1="${margin}" x2="${margin + w}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#00e5ff" stroke-opacity="${whole ? 0.55 : half ? 0.3 : 0.15}" stroke-width="${whole ? 1.4 : 1}"/>`;
    if (half) for (const x of [4, margin + w + 4]) svg += `<text x="${x}" y="${(y + 5).toFixed(1)}" font-size="${whole ? 15 : 12}" font-family="Helvetica" fill="${whole ? '#fff' : '#9fdfff'}">${m.toFixed(1)}</text>`;
  }
  // x ruler: metres along the strip from its left edge.
  for (let m = Math.ceil(a / ppm * 2) / 2; m * ppm <= b; m += 0.5) {
    const x = margin + (m * ppm - a) * k, whole = Math.abs(m - Math.round(m)) < 1e-6;
    svg += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${label - (whole ? 14 : 7)}" y2="${label}" stroke="#ffd60a" stroke-width="${whole ? 1.6 : 1}"/>`;
    if (whole) svg += `<text x="${(x - 6).toFixed(1)}" y="${label - 17}" font-size="13" font-family="Helvetica" fill="#ffd60a">${Math.round(m)}</text>`;
  }
  for (const [i, p] of strip.spans.entries()) {
    if (p.px[1] <= a || p.px[0] >= b) continue;
    const x0 = margin + (Math.max(a, p.px[0]) - a) * k, x1 = margin + (Math.min(b, p.px[1]) - a) * k;
    if (p.px[0] >= a) svg += `<line x1="${x0.toFixed(1)}" x2="${x0.toFixed(1)}" y1="${label}" y2="${label + outH}" stroke="#ff2d55" stroke-width="2"/>`;
    if (x1 - x0 > 60) svg += `<text x="${((x0 + x1) / 2 - 30).toFixed(1)}" y="20" font-size="18" font-family="Helvetica" fill="#fff">plot ${i + 1}</text>`;
  }
  svg += '</svg>';
  await sharp({create: {width: total, height: outH + label, channels: 3, background: BG}}).composite([{input: img, left: margin, top: label}, {input: Buffer.from(svg), left: 0, top: 0}]).png().toFile(file);
}

/** Close-ups: the crowns standing at least this far (m) over the eaves get a zoom of their own (their crest detail). */
export const ROOFLINE_ZOOM = {riseM: 1.6, padM: 0.6, k: 5, maxZooms: 3, maxW: 900, maxH: 500} as const;

export async function rooflineImages(strip: RooflineStrip, eaves: Map<string, number>, outDir: string): Promise<{path: string; what: string}[]> {
  fs.mkdirSync(outDir, {recursive: true});
  const {width: W, height: H, pixelsPerMetre: ppm} = strip, HM = H / ppm;
  const lowM = Math.max(0, Math.min(...strip.spans.map(s => eaves.get(s.pandId) ?? HM / 2)) - ROOFLINE_BELOW_M);
  const k = Math.max(1, Math.min(3, 440 / (H - lowM * ppm)));
  const out: {path: string; what: string}[] = [];
  for (let g = 0; g < strip.spans.length; g += 3) {
    const group = strip.spans.slice(g, g + 3), a = Math.max(0, group[0].px[0] - 16), b = Math.min(W, group.at(-1)!.px[1] + 16);
    const file = path.join(outDir, `roofline-${g + 1}-${g + group.length}.png`);
    await rulerCrop(strip, a, b, lowM, HM, k, file);
    out.push({path: file, what: `plots ${g + 1}-${g + group.length} from ${lowM.toFixed(1)} m over the pavement to the photo's top, x ${(a / ppm).toFixed(1)}-${(b / ppm).toFixed(1)} m along the strip`});
  }
  return out;
}

/** Close-ups of the tallest crowns for the crest read. */
export async function crestImages(strip: RooflineStrip, eaves: Map<string, number>, outDir: string, raw: Raw, near?: {x0M: number; x1M: number}[], z: {maxZooms: number; maxW: number; maxH: number; k: number} = ROOFLINE_ZOOM, narrowOnly = false): Promise<{path: string; what: string}[]> {
  fs.mkdirSync(outDir, {recursive: true});
  const {width: W, pixelsPerMetre: ppm} = strip, HM = strip.height / ppm;
  const out: {path: string; what: string}[] = [];
    // Zooms over the tallest skyline peaks (crests, steps, claws and finials are a few pixels at the strip's scale).
    const sk = stripSkylines(raw, strip, eaves);
    const peaks = sk.flatMap(p => skylineBumps(p, ppm, SKYLINE.stepM, {...ROOFLINE_CLAIM, bumpRiseM: ROOFLINE_ZOOM.riseM})).filter(b => !narrowOnly || narrowing(sk, b, ppm)).sort((x, y) => x.x0M - y.x0M);
    const runs: {x0: number; x1: number; top: number; e: number}[] = [];
    for (const b of peaks) { const e = eaves.get(b.pandId) ?? 0, last = runs.at(-1); if (last && b.x0M - last.x1 < 0.5) { last.x1 = b.x1M; last.top = Math.max(last.top, b.topM); last.e = Math.min(last.e, e); } else runs.push({x0: b.x0M, x1: b.x1M, top: b.topM, e}); }
    const keep = near ? runs.filter(z => near.some(n => Math.min(n.x1M, z.x1) - Math.max(n.x0M, z.x0) > 0.3)) : runs;
    for (const [j, q] of keep.sort((x, y) => (y.top - y.e) - (x.top - x.e)).slice(0, z.maxZooms).sort((x, y) => x.x0 - y.x0).entries()) {
      const a = Math.max(0, Math.round((q.x0 - ROOFLINE_ZOOM.padM) * ppm)), b = Math.min(W, Math.round((q.x1 + ROOFLINE_ZOOM.padM) * ppm));
      const lo = Math.max(0, q.e + 0.3, q.top - 2.8), hi = Math.min(HM, q.top + 1), kz = Math.min(z.k, z.maxW / (b - a), z.maxH / ((hi - lo) * ppm));
      const file = path.join(outDir, `roofline-zoom-${j + 1}.png`);
      await rulerCrop(strip, a, b, lo, hi, kz, file);
      out.push({path: file, what: `close-up of x ${(a / ppm).toFixed(1)}-${(b / ppm).toFixed(1)} m, ${lo.toFixed(1)}-${hi.toFixed(1)} m high `});
    }
  return out;
}

/** A skyline bump that narrows to its top (a gable or crest): its top 0.4 m is under 45 % of its width (a raised block's is not). */
export function narrowing(sk: ReturnType<typeof stripSkylines>, b: SkylineBump, ppm: number): boolean {
  const p = sk.find(q => q.pandId === b.pandId);
  if (!p) return false;
  const cols = p.tops.map((t, k) => ({x: p.px[0] / ppm + (k + 0.5) * SKYLINE.stepM, t})).filter(c => c.x >= b.x0M && c.x <= b.x1M && c.t !== null);
  return cols.filter(c => c.t! >= b.topM - 0.4).length * SKYLINE.stepM <= 0.45 * (b.x1M - b.x0M);
}

/** Round E 3 close-ups: at most two, smaller (the one call carries them beside the row crops). */
export const ROOFLINE_ZOOM1 = {maxZooms: 2, maxW: 640, maxH: 380, k: 4} as const;

/**
 * Round E 3: the inventory and the crest pieces in one call (E 2 made two: 12-28k tokens a face). The row crops, plus
 * close-ups of the tall narrowing peaks only when the strip has one (no gable, no close-up); effort medium (low read the attic windows 0.3-0.6 m short on mieris-14-22).
 */
export async function rooflineRead1(face: string, street: string, strip: RooflineStrip, eaves: Map<string, number>, o: {outDir: string; model?: string; ledgerFace?: string; raw: Raw; effort?: 'low' | 'medium' | 'high'}): Promise<RooflineReadResult> {
  const images = await rooflineImages(strip, eaves, o.outDir), ppm = strip.pixelsPerMetre;
  const zooms = await crestImages(strip, eaves, o.outDir, o.raw, undefined, ROOFLINE_ZOOM1, true);
  const bumps = stripSkylines(o.raw, strip, eaves).flatMap(p => skylineBumps(p, ppm, SKYLINE.stepM));
  const all = [...images, ...zooms];
  const r = await modelCall<Parameters<typeof normaliseRead1>[0]>({backend: 'claude', model: o.model ?? 'claude-sonnet-5-5', system: ROOFLINE_READ1_SYSTEM, schema: ROOFLINE_READ1_SCHEMA as object, effort: o.effort ?? 'medium',
    prompt: rooflineReadPrompt({street, plots: strip.spans.map((s, i) => ({n: i + 1, x0M: s.px[0] / ppm, x1M: s.px[1] / ppm, eavesM: eaves.get(s.pandId) ?? 0})), images: all.map(i => i.what), bumps}),
    images: all.map(i => i.path), stage: 'roofline-read1', face: o.ledgerFace ?? face, timeoutMs: 600_000});
  const read = r.ok && Array.isArray(r.value?.elements) ? normaliseRead1(r.value) : null;
  return {read, ...(r.ok ? {} : {error: r.error ?? 'no answer'}), usage: r.usage, cached: r.cached, images: all.map(i => i.path), calls: [{stage: 'roofline-read1', usage: r.usage, cached: r.cached}], crest: [], merged: []};
}

export interface RooflineReadResult { read: RooflineRead | null; error?: string; usage: Usage; cached: boolean; images: string[]; calls: {stage: string; usage: Usage; cached: boolean}[]; crest: CrestReadCrown[]; merged: string[] }

const addUsage = (a: Usage, b: Usage): Usage => ({input: a.input + b.input, cacheCreation: a.cacheCreation + b.cacheCreation, cacheRead: a.cacheRead + b.cacheRead, output: a.output + b.output, total: a.total + b.total});

/** The inventory call over the row crops, then the crest call over the crowns' close-ups (merged into the gables). */
export async function rooflineRead(face: string, street: string, strip: RooflineStrip, eaves: Map<string, number>, o: {outDir: string; model?: string; ledgerFace?: string; raw: Raw}): Promise<RooflineReadResult> {
  const images = await rooflineImages(strip, eaves, o.outDir), ppm = strip.pixelsPerMetre;
  const bumps = stripSkylines(o.raw, strip, eaves).flatMap(p => skylineBumps(p, ppm, SKYLINE.stepM));
  const r = await modelCall<RooflineRead>({backend: 'claude', model: o.model ?? 'claude-sonnet-5-5', system: ROOFLINE_READ_SYSTEM, schema: ROOFLINE_READ_SCHEMA as object,
    prompt: rooflineReadPrompt({street, plots: strip.spans.map((s, i) => ({n: i + 1, x0M: s.px[0] / ppm, x1M: s.px[1] / ppm, eavesM: eaves.get(s.pandId) ?? 0})), images: images.map(i => i.what), bumps}),
    images: images.map(i => i.path), stage: 'roofline-read', face: o.ledgerFace ?? face, timeoutMs: 600_000});
  const calls = [{stage: 'roofline-read', usage: r.usage, cached: r.cached}];
  let read = r.ok && Array.isArray(r.value?.elements) ? r.value : null, crest: CrestReadCrown[] = [], merged: string[] = [], usage = r.usage;
  const zooms = read && read.elements.some(e => e.kind === 'gable') ? await crestImages(strip, eaves, o.outDir, o.raw, read.elements.filter(e => e.kind === 'gable')) : [];
  if (read && zooms.length) {
    const c = await modelCall<{crowns: CrestReadCrown[]}>({backend: 'claude', model: o.model ?? 'claude-sonnet-5-5', system: CREST_READ_SYSTEM, schema: CREST_READ_SCHEMA as object,
      prompt: `${street}. Images: ${zooms.map((z, i) => `image ${i + 1} = ${z.what}`).join('; ')}. Give every crown top with all its fields.`, images: zooms.map(z => z.path), stage: 'roofline-crest', face: o.ledgerFace ?? face, timeoutMs: 600_000});
    calls.push({stage: 'roofline-crest', usage: c.usage, cached: c.cached});
    usage = addUsage(usage, c.usage);
    if (c.ok && Array.isArray(c.value?.crowns)) { crest = c.value.crowns; const m = mergeCrests(read, crest); read = m.read; merged = m.merged; }
  }
  return {read, ...(r.ok ? {} : {error: r.error ?? 'no answer'}), usage, cached: r.cached, images: [...images, ...zooms].map(i => i.path), calls, crest, merged};
}

/**
 * Per plot, the strip skyline (skyline.ts columns) with the columns that abstain: unread (blown sky through the top),
 * clipped at the photo's top, or leafy (a third of the pixels between the eaves and the column top green foliage).
 */
export function stripSkylines(raw: Raw, strip: RooflineStrip, eaves: Map<string, number>): {pandId: string; px: [number, number]; eavesM: number; tops: (number | null)[]; abstain: boolean[]}[] {
  const ppm = strip.pixelsPerMetre, H = raw.height, HM = H / ppm;
  return strip.spans.map(sp => {
    const e = eaves.get(sp.pandId) ?? 0, s = skyline(raw, sp.px, ppm, 'strip'), step = SKYLINE.stepM * ppm;
    const abstain = s.tops.map((t, k) => {
      if (t === null || t >= HM - 0.15) return true;
      const x0 = Math.round(sp.px[0] + k * step), x1 = Math.round(sp.px[0] + (k + 1) * step), y0 = Math.max(0, Math.round(H - Math.max(t, e + 0.5) * ppm)), y1 = Math.min(H - 1, Math.round(H - e * ppm));
      let n = 0, leaf = 0;
      for (let x = x0; x < x1 && x < raw.width; x++) for (let y = y0; y < y1; y++) {
        const o = (y * raw.width + x) * 3, r = raw.rgb[o], g = raw.rgb[o + 1], b = raw.rgb[o + 2];
        n++; if (g > r + 6 && g > b + 6) leaf++;
      }
      return n > 0 && leaf / n > 1 / 3;
    });
    return {pandId: sp.pandId, px: sp.px, eavesM: e, tops: s.tops, abstain};
  });
}

/** The roofline claim of a face: every strip bump against the read's elements. */
export function rooflineClaim(raw: Raw, strip: RooflineStrip, eaves: Map<string, number>, read: RooflineRead): {bumps: SkylineBump[]; unclaimed: SkylineBump[]; abstainShare: number} {
  const sk = stripSkylines(raw, strip, eaves);
  const bumps = sk.flatMap(p => skylineBumps(p, strip.pixelsPerMetre, SKYLINE.stepM));
  const all = sk.flatMap(p => p.abstain);
  return {bumps, unclaimed: unclaimedBumps(bumps, read.elements), abstainShare: +(all.filter(Boolean).length / Math.max(1, all.length)).toFixed(2)};
}

if (process.argv[1]?.endsWith('lean/roofline-read.ts')) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, dir = arg('dir')!;
  const strip = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'strip.json'), 'utf8'));
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  const eaves = new Map<string, number>((report.perPand as {pand: string; eavesM: number}[]).map(p => [p.pand, p.eavesM]));
  const raw = await readRaw(strip.image);
  const r = await rooflineRead(face, strip.street ?? face, strip, eaves, {outDir: path.resolve('artifacts/face-e2', face, 'roofline-read'), ledgerFace: arg('ledger-face'), raw});
  if (!r.read) throw Error(r.error);
  for (const e of r.read.elements) console.log(JSON.stringify(e));
  console.log(JSON.stringify(r.read.roof), r.read.note);
  for (const m of r.merged) console.log('crest:', m);
  const c = rooflineClaim(raw, strip, eaves, r.read);
  console.log(`bumps ${c.bumps.length}, unclaimed ${c.unclaimed.length}: ${JSON.stringify(c.unclaimed)}`);
  console.log(`tokens ${r.usage.total}${r.cached ? ' (cached)' : ''}`);
}
