/**
 * Lean face pipeline, stage 1 (seed, no model): strip, measurements and plot crops for one face.
 *
 *   node --import tsx scripts/block-face/lean/facts.ts --face=<id>
 *
 * The strip: staging/block-face/<face>/strip.jpg, else the archived copy (map-recall2-source-data block-face-strips/ or
 * models/<face>/files/, or the liked-faces archive) when its size matches strip.json, else a fresh intake on the
 * strip's own date (scripts/block-face/intake.ts; the tracked records it rewrites carry only fetch dates). Measures:
 * measureFace (draft-type.ts: storey lines, window columns, bay pitch, skyline eaves and crown, strip palette),
 * wallFit per span (stripPalette.measureStripWallFit), strip structure (balcony stack, bay), strip quality, the
 * Rijksmonument register's gable and elements, ground use from uses.json, the retail-template shopfront flag.
 * Crops: artifacts/lean-faces/<face>/plots/<n>-<pand6>.jpg (full height) and <n>-<pand6>-x2.jpg (upscaled, for the author).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {measureFace} from '../draft-type.ts';
import {intake} from '../intake.ts';
import {measureStripWallFit} from '../../../src/canalRecall/blockFace/stripPalette.ts';
import {measureStripStructure} from '../../../src/canalRecall/blockFace/stripStructure.ts';
import {spanQuality} from '../../../src/canalRecall/blockFace/stripQuality.ts';
import type {PandRecord} from '../../../src/canalRecall/blockFace/typeDraft.ts';
import {chooseEaves, groundUseOf, type FaceFacts, type PlotFacts} from '../../../src/canalRecall/blockFace/lean/facts.ts';

export const FACES = 'scripts/block-face/faces', STAGING = 'staging/block-face', LEAN_OUT = 'artifacts/lean-faces';
const readJson = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const HOME = os.homedir();
const ARCHIVES = (face: string) => [
  path.join(HOME, 'Code/map-recall2-source-data/block-face-strips', face, 'strip.jpg'),
  path.join(HOME, 'Code/map-recall2-source-data/models', face, 'files', 'strip.jpg'),
  path.join(HOME, 'Code/map-recall2-archive/liked-faces-20261122', face, 'strip.jpg'),
];

/** Makes sure staging/block-face/<face>/strip.jpg exists at strip.json's size; returns its path. */
export async function ensureStrip(face: string): Promise<string> {
  const dir = path.join(FACES, face), strip = readJson(path.join(dir, 'strip.json'));
  const target = path.join(STAGING, face, 'strip.jpg');
  const fits = async (f: string) => { const m = await sharp(f).metadata(); return m.width === strip.width && m.height === strip.height; };
  if (fs.existsSync(target) && await fits(target)) return target;
  // Size alone is not registration: an archived re-strip can share strip.json's size with shifted spans. When the archive
  // keeps its own strip.json, every tracked span must appear in it within 3 px (it may list extra pands).
  const registered = (a: string) => {
    const j = path.join(path.dirname(a), 'strip.json');
    if (!fs.existsSync(j)) return true;
    const s = readJson(j).spans as {pandId: string; px: [number, number]}[];
    return (strip.spans as {pandId: string; px: [number, number]}[]).every(t => { const x = s.find(y => y.pandId === t.pandId); return !!x && Math.abs(x.px[0] - t.px[0]) <= 3 && Math.abs(x.px[1] - t.px[1]) <= 3; });
  };
  for (const a of ARCHIVES(face)) if (fs.existsSync(a) && await fits(a) && registered(a)) { fs.mkdirSync(path.dirname(target), {recursive: true}); fs.copyFileSync(a, target); return target; }
  const disc = readJson(path.join(dir, 'discovery.json'));
  console.log(`${face}: no strip on disk; intake on ${strip.date}`);
  await intake({face, street: disc.street, seed: disc.seed, from: disc.members[0], to: disc.members.at(-1), date: strip.date, ppm: strip.pixelsPerMetre});
  // The intake rewrites strip.json (a re-strip may differ by a few rows); the image must match the new record.
  const now = readJson(path.join(dir, 'strip.json'));
  const m = fs.existsSync(target) ? await sharp(target).metadata() : null;
  if (!m || m.width !== now.width || m.height !== now.height) throw Error(`${face}: intake did not produce a strip matching strip.json`);
  return target;
}

let monuments: {gables: Record<string, string>; facts: Record<string, any>} | null = null;
let shopfronts: Set<string> | null = null;
function register(pandId: string): PlotFacts['register'] {
  monuments ??= {gables: readJson('public/data/extracts/amsterdam/monument-gables.json').buildings, facts: readJson('public/data/extracts/amsterdam/monument-facts.json').buildings};
  const k = `NL.IMBAG.Pand.${pandId}`, g = monuments.gables[k], f = monuments.facts[k];
  if (!g && !f) return null;
  return {...(g ? {gable: g} : {}), ...(f?.elements ? {elements: f.elements.map((e: any) => e.key)} : {})};
}
export function retailTemplate(pandId: string): boolean {
  shopfronts ??= new Set(Object.keys(readJson('public/data/extracts/amsterdam/shopfronts.json').buildings).filter(k => k.startsWith('NL.IMBAG.Pand.')).map(k => k.slice(14)));
  return shopfronts.has(pandId);
}

export async function faceFacts(face: string): Promise<FaceFacts> {
  const dir = path.join(FACES, face), strip = readJson(path.join(dir, 'strip.json')), disc = readJson(path.join(dir, 'discovery.json'));
  const jpg = await ensureStrip(face);
  const uses = fs.existsSync(path.join(dir, 'uses.json')) ? readJson(path.join(dir, 'uses.json')) : {pands: []};
  const record = new Map<string, PandRecord>();
  const factsOf = new Map<string, any>();
  for (const s of strip.spans) {
    const f = readJson(path.join(dir, 'pands', s.pandId, 'facts.json'));
    factsOf.set(s.pandId, f);
    record.set(s.pandId, {pandId: s.pandId, face, builtYear: f.heights.builtYear ?? f.attributes?.oorspronkelijkbouwjaar ?? null, storeys3dbag: f.heights.storeys ?? null, frontWidthM: f.fronts[0].widthM, eavesM: f.fronts[0].eavesM});
  }
  const measures = await measureFace(face, new Set(strip.spans.map((s: any) => s.pandId)), record, {brightSky: true});
  const {data, info} = await sharp(jpg).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const rgb = new Uint8Array(data.buffer, data.byteOffset, data.length), W = info.width, H = info.height, ppm = strip.pixelsPerMetre;
  const out = path.join(LEAN_OUT, face, 'plots');
  fs.mkdirSync(out, {recursive: true});
  const plots: PlotFacts[] = [];
  for (const [i, s] of (strip.spans as any[]).entries()) {
    const m = measures.find(x => x.pandId === s.pandId)!, f = factsOf.get(s.pandId);
    const u = uses.pands.find((p: any) => p.pandId === s.pandId);
    const px: [number, number] = [Math.max(0, s.px[0]), Math.min(W, s.px[1])];
    const eaves = {bagM: m.eavesM, skylineM: m.skylineEavesM, ...chooseEaves(m.eavesM, m.skylineEavesM)};
    const wf = measureStripWallFit({rgb, width: W, height: H, x0: px[0], x1: px[1], pixelsPerMetre: ppm, eavesM: eaves.useM});
    const st = measureStripStructure({rgb, width: W, height: H, x0: px[0], x1: px[1], pixelsPerMetre: ppm, eavesM: eaves.useM});
    const q = spanQuality(rgb, W, {x0: px[0], x1: px[1], y0: Math.max(0, Math.round(H - eaves.useM * ppm)), y1: H});
    const address = (u?.addresses?.[0]) ?? `${disc.street} (${s.pandId.slice(-6)})`;
    plots.push({
      pandId: s.pandId, slug: `${face.split('-')[0]}-${s.pandId.slice(-6)}`, address,
      builtYear: record.get(s.pandId)!.builtYear, widthM: +f.fronts[0].widthM.toFixed(2), px, eaves,
      crown: m.crown, roofMaxM: typeof f.heights?.roofMaxM === 'number' ? +f.heights.roofMaxM.toFixed(2) : null, storeys: {bag: m.storeys3dbag, strip: m.storeys}, windowCols: m.windowCols, ...(m.windowColWidthsM ? {windowColWidthsM: m.windowColWidthsM} : {}), pitchColumns: m.pitchColumns, windowWidthM: m.windowWidthM,
      storey: m.storey, upperWindowRows: m.storey ? m.storey.sillM.length : null, glazing: m.glazing,
      wall: wf ? {hex: wf.hex, pick: wf.pick, brickSplit: wf.brickSplit, neutralised: wf.neutralised, pixels: wf.pixels} : null,
      palette: m.palette, bandRunsM: m.bandRunsM,
      structure: st ? {balconies: st.balconies, bayWidthM: st.bayWidthM, openAxes: st.openAxes.length, why: st.balconyWhy} : null,
      register: register(s.pandId), roofType: m.roofType,
      ground: groundUseOf(u, s.date ?? strip.date), retailTemplate: retailTemplate(s.pandId),
      quality: {usable: q.usable, bad: q.bad},
    });
    const name = `${String(i + 1).padStart(2, '0')}-${s.pandId.slice(-6)}`;
    const crop = sharp(jpg).extract({left: px[0], top: 0, width: px[1] - px[0], height: H});
    await crop.clone().jpeg({quality: 88}).toFile(path.join(out, `${name}.jpg`));
    await sharp(jpg).extract({left: px[0], top: 0, width: px[1] - px[0], height: H}).resize({height: Math.min(1600, H * 2), kernel: 'lanczos3'}).jpeg({quality: 90}).toFile(path.join(out, `${name}-x2.jpg`));
  }
  await ensureLabelled(face, jpg, strip.spans.map((s: any) => s.px));
  return {face, street: disc.street, stripDate: strip.date, pixelsPerMetre: ppm, strip: {width: W, height: H, heightM: strip.heightM, image: path.resolve(jpg)}, plots};
}

/** staging/block-face/<face>/strip-labelled.png when the intake did not leave one: plot lines and numbers under the strip. */
async function ensureLabelled(face: string, jpg: string, spans: [number, number][]) {
  const file = path.join(STAGING, face, 'strip-labelled.png');
  if (fs.existsSync(file)) return;
  const m = await sharp(jpg).metadata(), W = m.width!, H = m.height!, band = 44;
  const svg = `<svg width="${W}" height="${H + band}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="${H}" width="${W}" height="${band}" fill="#2b3036"/>` +
    spans.map(([a], i) => `<line x1="${a}" y1="0" x2="${a}" y2="${H}" stroke="#ff2d55" stroke-width="2"/><text x="${a + 6}" y="${H + 30}" font-size="24" font-family="Helvetica" fill="#fff">${i + 1}</text>`).join('') + '</svg>';
  await sharp({create: {width: W, height: H + band, channels: 3, background: '#2b3036'}}).composite([{input: jpg, left: 0, top: 0}, {input: Buffer.from(svg), left: 0, top: 0}]).png().toFile(file);
}

export const plotCrop = (face: string, i: number, pandId: string, x2 = false) => path.resolve(LEAN_OUT, face, 'plots', `${String(i + 1).padStart(2, '0')}-${pandId.slice(-6)}${x2 ? '-x2' : ''}.jpg`);

if (process.argv[1]?.endsWith('lean/facts.ts')) {
  const face = process.argv.find(a => a.startsWith('--face='))?.slice(7);
  if (!face) throw Error('Use --face=<id>');
  const ff = await faceFacts(face);
  for (const p of ff.plots) console.log(`${p.pandId.slice(-6)} ${p.address.padEnd(28)} ${p.builtYear} w ${p.widthM} eaves ${p.eaves.useM} (${p.eaves.why}) storeys ${p.storeys.strip}/${p.storeys.bag} cols ${p.windowCols} rows ${p.upperWindowRows} wall ${p.wall?.hex} crown ${JSON.stringify(p.crown)} bal ${p.structure?.balconies} ${p.ground.use}${p.retailTemplate ? ' RETAIL' : ''}`);
}
