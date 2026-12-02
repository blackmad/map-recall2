/**
 * Lean faces, window size I/O (src/canalRecall/blockFace/lean/windowSize.ts): per plot front, the strip's windows
 * (measureFacade's colour-cluster mask on the front's span of the strip, read against the storey bands the model draws)
 * and the drawn windows (the round's review/facade-compare.json glazed openings).
 *
 *   node --import tsx scripts/block-face/lean/windowSize.ts --face=<id> --dir=<round dir>   (prints the readings and the check)
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {measureFacade, type FacadeImage} from '../../../src/canalRecall/buildingRecipe/measureFacade.ts';
import {classifyPixel} from '../../../src/canalRecall/blockFace/stripPalette.ts';
import {clusterOpen, drawnWindows, frameInclusive, FRONT_SPLIT, fitFrontSplit, splitCandidates, storeyBands, stripWindows, windowSizeCheck, type FrontWindowReading, type WindowsReading} from '../../../src/canalRecall/blockFace/lean/windowSize.ts';
import type {FaceDesigns} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import {houseIntents, type BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {PREWAR_JOINERY} from '../../../src/canalRecall/buildingRecipe/fit.ts';

export type Raw = {rgb: Uint8Array; width: number; height: number};
export async function readRaw(file: string): Promise<Raw> {
  const {data, info} = await sharp(file).removeAlpha().raw().toBuffer({resolveWithObject: true});
  return {rgb: new Uint8Array(data.buffer, data.byteOffset, data.length), width: info.width, height: info.height};
}
/** One span of the strip as a metric facade image (draft-type.ts spanImage: void pixels left out). */
function spanImage(raw: Raw, px: [number, number], ppm: number, heightM: number): FacadeImage {
  const width = px[1] - px[0], height = raw.height, rgb = new Uint8Array(width * height * 3), valid = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * raw.width + px[0] + x) * 3, o = y * width + x, p: [number, number, number] = [raw.rgb[i], raw.rgb[i + 1], raw.rgb[i + 2]];
    if (classifyPixel(p) === 'void') continue;
    valid[o] = 255; rgb.set(p, o * 3);
  }
  return {width, height, rgb, valid, ppm, topM: heightM};
}

/** The strip's windows of one span [px0, px1) against the drawn storey bands. */
/** The opening-share grid of one strip span (row 0 at `topM`): measureFacade's cluster mask, white frames added when asked. */
export function spanGrid(raw: Raw, px: [number, number], ppm: number, heightM: number, bands: ReturnType<typeof storeyBands>, frames = false, topM?: number): {open: Float32Array; cols: number; rows: number; cell: number; topM: number} | null {
  if (!bands.length || px[1] - px[0] < 1.5 * ppm) return null;
  const top = topM ?? bands.at(-1)!.band[1], widthM = (px[1] - px[0]) / ppm;
  try {
    const image = spanImage(raw, px, ppm, heightM);
    const m = measureFacade({image, box: {u0: 0, u1: widthM, v0: 0, v1: top}, lines: [0, ...bands.map(b => b.band[0]), top], groundBandM: bands[0].band[0]});
    if (!m.clusterMask || !m.wall.cells) return null;
    const open = clusterOpen(m.clusterMask);
    if (frames) {
      const bright = brightCells(image, m.cols, m.rows, m.cell, top);
      for (let k = 0; k < open.length; k++) if (!Number.isNaN(open[k]) && bright[k]) open[k] = 1;
    }
    return {open, cols: m.cols, rows: m.rows, cell: m.cell, topM: top};
  } catch { return null; }
}

/** Columns [c0, c1) of a grid as a grid of their own. */
export function sliceGrid(g: {open: Float32Array; cols: number; rows: number; cell: number; topM: number}, c0: number, c1: number) {
  const a = Math.max(0, c0), b = Math.min(g.cols, c1), cols = b - a, open = new Float32Array(cols * g.rows);
  for (let j = 0; j < g.rows; j++) for (let i = 0; i < cols; i++) open[j * cols + i] = g.open[j * g.cols + a + i];
  return {...g, open, cols};
}

/** The strip's windows of one span [px0, px1) against the drawn storey bands. */
export function stripSpan(raw: Raw, px: [number, number], ppm: number, heightM: number, bands: ReturnType<typeof storeyBands>, groupM?: number, frames = false): WindowsReading | null {
  const g = spanGrid(raw, px, ppm, heightM, bands, frames);
  if (!g) return null;
  return stripWindows({...g, bands, ...(groupM ? {groupM} : {}), ...(frames ? {minColumnShare: WINDOW_FRAMES.columnShare} : {})});
}

/**
 * White window frames and curtains (schuyt-18-34 237370: shaded French windows whose glass reads as brick in the cluster
 * mask, their white frames plain on the photo): a cell is bright when `WINDOW_FRAMES.cellShare` of its pixels are light
 * and unsaturated. A front whose wall is light itself (stucco, white paint: the bright share's median over the cells
 * over `WINDOW_FRAMES.wallShare`) gets none.
 */
export const WINDOW_FRAMES = {luma: 150, chroma: 45, cellShare: 0.3, wallShare: 0.25, columnShare: 0.2} as const;
function brightCells(img: FacadeImage, cols: number, rows: number, cell: number, topM: number): Uint8Array {
  const out = new Uint8Array(cols * rows), share = new Float32Array(cols * rows), ppm = img.ppm;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    let n = 0, b = 0;
    const y0 = Math.round((img.topM - (topM - j * cell)) * ppm), y1 = Math.round((img.topM - (topM - (j + 1) * cell)) * ppm);
    for (let y = Math.max(0, y0); y < Math.min(img.height, y1); y++) for (let x = Math.round(i * cell * ppm); x < Math.min(img.width, Math.round((i + 1) * cell * ppm)); x++) {
      const o = y * img.width + x;
      if (!img.valid![o]) continue;
      n++;
      const r = img.rgb[o * 3], g = img.rgb[o * 3 + 1], bl = img.rgb[o * 3 + 2];
      if (0.2126 * r + 0.7152 * g + 0.0722 * bl > WINDOW_FRAMES.luma && Math.max(r, g, bl) - Math.min(r, g, bl) < WINDOW_FRAMES.chroma) b++;
    }
    share[j * cols + i] = n ? b / n : 0;
  }
  const sorted = [...share].sort((x, y) => x - y);
  if (sorted[sorted.length >> 1] > WINDOW_FRAMES.wallShare) return out;
  for (let k = 0; k < out.length; k++) out[k] = share[k] >= WINDOW_FRAMES.cellShare ? 1 : 0;
  return out;
}

/**
 * Every plot front's strip and drawn windows. `fc` is the round's facade-compare (per plot: `fronts` with t0/t1, storey
 * heights and ground storeys; `openings.glazed` from 0.05 m into the span); `intent` the compiled block-face intent (its
 * resolved fronts give each front's kit storeys); `designOf` the plot's design id.
 */
export function frontReadings(raw: Raw, a: {spans: {pandId: string; px: [number, number]}[]; ppm: number; heightM: number; fc: any[]; intent: BlockFaceIntent; designOf: (pandId: string) => string;
  /** Multi-front plots whose front split was measured (measureSplits): their fronts are read, window groups joined. */
  measured?: Map<string, number>;
  /** Round B: plots built before 1940 (the kit draws their windows in a 0.115 m frame, PREWAR_JOINERY). */
  preWar?: (pandId: string) => boolean}): FrontWindowReading[] {
  const houses = houseIntents(a.intent), out: FrontWindowReading[] = [];
  a.spans.forEach((s, i) => {
    const f = a.fc[i], fronts: any[] = f?.fronts ?? [], hf = houses[i]?.fronts ?? [];
    const px: [number, number] = [Math.max(0, s.px[0]), Math.min(raw.width, s.px[1])];
    const spanM = (px[1] - px[0]) / a.ppm;
    const glazed = (f?.openings?.glazed ?? []).map((o: any) => ({...o, t0: o.t0 + 0.05, t1: o.t1 + 0.05}));
    // A measured split (measureSplits): one grid over the whole span (the clusters of one front alone differ), sliced per front.
    const split = fronts.length > 1 && a.measured?.has(s.pandId);
    const allBands = fronts.map(fr => storeyBands(fr.storeyHeightsM, fr.groundStoreys));
    const grid = split ? spanGrid(raw, px, a.ppm, a.heightM, allBands.reduce((x, y) => (y.at(-1)?.band[1] ?? 0) > (x.at(-1)?.band[1] ?? 0) ? y : x), true) : null;
    fronts.forEach((fr, k) => {
      const t0 = Math.max(0, fr.t0 + 0.05), t1 = Math.min(spanM, fr.t1 + 0.05);
      if (t1 - t0 < 1.5) return;
      const bands = storeyBands(fr.storeyHeightsM, fr.groundStoreys, (hf[k] as any)?.storeys);
      const sub: [number, number] = [px[0] + Math.round(t0 * a.ppm), px[0] + Math.round(t1 * a.ppm)];
      // Drawn openings in span metres; the strip reading in the front's own metres from t0: shift the drawn ones.
      // Round B: frame-inclusive on both sides: the front's own frame (windowFrames.frame, else the kit's pre-1940 frame).
      const frameM = (hf[k] as any)?.windowFrames?.frame ?? (a.preWar?.(s.pandId) ? PREWAR_JOINERY.frameM : undefined);
      const drawn = drawnWindows(glazed.map((o: any) => ({...o, t0: o.t0 - t0, t1: o.t1 - t0})), bands, [0, t1 - t0], frameM);
      // A multi-front design (schuyt-18-34 237370: four fronts at equal shares of a 16.8 m block) is cut into fronts by
      // the design's shares, not by the photo's: the strip's windows of a share need not be that front's, so it is not read.
      const multi = fronts.length > 1 && !split;
      const strip = multi ? null : split ? (grid ? stripWindows({...sliceGrid(grid, Math.round(t0 / grid.cell), Math.round(t1 / grid.cell)), bands, groupM: a.measured!.get(s.pandId)!, minColumnShare: WINDOW_FRAMES.columnShare}) : null)
        // Round B (frame-inclusive openings): the plain cluster read and the read with white frames counted, combined.
        : frameInclusive(stripSpan(raw, sub, a.ppm, a.heightM, bands), stripSpan(raw, sub, a.ppm, a.heightM, bands, undefined, true));
      out.push({pandId: s.pandId, design: a.designOf(s.pandId), front: k, widthM: +(t1 - t0).toFixed(2), strip, drawn,
        ...(multi ? {unread: `one of ${fronts.length} fronts cut by the design's shares, not the photo's`} : {})});
    });
  });
  return out;
}

/** The pand's BAG front chain vertices as metres along its strip span (facts.json fronts[0].chainRD on the strip frame). */
export function chainAlongM(face: string, pandId: string, strip: any, span: {x0M: number}): number[] {
  const f = path.join('scripts/block-face/faces', face, 'pands', pandId, 'facts.json');
  if (!fs.existsSync(f) || !strip.frame?.uRD) return [];
  const chain: [number, number][] = JSON.parse(fs.readFileSync(f, 'utf8')).fronts?.[0]?.chainRD ?? [];
  const {midRD, uRD} = strip.frame;
  return chain.map(p => +((p[0] - midRD[0]) * uRD[0] + (p[1] - midRD[1]) * uRD[1] - span.x0M).toFixed(2));
}

/**
 * Measure the front split of every multi-front own design (its first plot) and write the shares into the design
 * (mutates `fd`), with a receipt in its notes. Returns the measured plots and what was done.
 */
export function measureSplits(raw: Raw, a: {face: string; strip: any; fc: any[]; fd: FaceDesigns; intent: BlockFaceIntent}): {measured: Map<string, number>; log: {design: string; pand: string; split: ReturnType<typeof fitFrontSplit>; receipt: string}[]} {
  const ppm = a.strip.pixelsPerMetre, measured = new Map<string, number>(), log: {design: string; pand: string; split: ReturnType<typeof fitFrontSplit>; receipt: string}[] = [];
  const houses = houseIntents(a.intent);
  a.fd.plots.forEach((p, i) => {
    const d = a.fd.designs.find(x => x.id === p.design);
    if (!d?.design || d.design.fronts.length < 2 || a.fd.plots.findIndex(x => x.design === p.design) !== i) return;
    const span = a.strip.spans[i], f = a.fc[i], fronts: any[] = f?.fronts ?? [];
    if (!span || fronts.length !== d.design.fronts.length) return;
    const widthM = (span.px[1] - span.px[0]) / ppm;
    // The full span read on the bands most fronts draw (a corner tower's storeys differ).
    const key = (x: any) => x.storeyHeightsM.join('/'), common = fronts.map(key).sort((x, y) => fronts.filter(z => key(z) === y).length - fronts.filter(z => key(z) === x).length)[0];
    const fr = fronts.find(x => key(x) === common);
    // Window groups at `groupM` (a French pair is one window); when that fits no split, the plain runs (bilder-236022-167243
    // 236474: windows 0.45 m apart read as pairs).
    const bandsC = storeyBands(fr.storeyHeightsM, fr.groundStoreys);
    let groupM: number = FRONT_SPLIT.groupM, reading = stripSpan(raw, span.px, ppm, raw.height / ppm, bandsC, groupM, true);
    if (!reading) return;
    const bays = houses[i].fronts.map((x: any) => typeof x.bays === 'number' ? x.bays : Array.isArray(x.bays) ? Math.max(...x.bays.slice(x.bays.length > 1 ? 1 : 0)) : 1);
    const authorEdgesM = fronts.slice(1).map(x => Math.max(0, x.t0 + 0.05));
    const chain = chainAlongM(a.face, p.pandId, a.strip, span);
    let candidatesM = splitCandidates(reading.runsM, chain, widthM);
    let split = fitFrontSplit({groupsM: reading.runsM, candidatesM, widthM, bays, authorEdgesM});
    if (!split) {
      const fine = stripSpan(raw, span.px, ppm, raw.height / ppm, bandsC, FRONT_SPLIT.fineGroupM, true);
      const c2 = fine ? splitCandidates(fine.runsM, chain, widthM) : [];
      const s2 = fine ? fitFrontSplit({groupsM: fine.runsM, candidatesM: c2, widthM, bays, authorEdgesM}) : null;
      if (s2) { split = s2; reading = fine!; candidatesM = c2; groupM = FRONT_SPLIT.fineGroupM; }
    }
    const receipt = split?.confirmed
      ? `lean front split (windowSize.ts fitFrontSplit): the author's split confirmed by the strip, window groups per front ${split.counts.join('/')} = bays ${bays.join('/')}`
      : split
      ? `lean front split (windowSize.ts fitFrontSplit): edges ${split.edgesM.join(', ')} m (author ${authorEdgesM.map(x => x.toFixed(2)).join(', ')}) from BAG chain vertices [${chain.join(', ')}] and strip wall gaps; window groups per front ${split.counts.join('/')} vs bays ${bays.join('/')} (author's split ${split.authorCounts.join('/')}); shares ${split.shares.join('/')}`
      : `lean front split: kept the author's shares (window groups [${reading.runsM.map(g => g.join('-')).join(', ')}], candidates [${candidatesM.join(', ')}], no split fits the bays ${bays.join('/')} better)`;
    if (split) {
      if (!split.confirmed) d.design.fronts.forEach((x: any, k: number) => { x.share = split.shares[k]; });
      measured.set(p.pandId, groupM);
    }
    d.design.notes = [...(d.design.notes ?? []).filter(n => !n.startsWith('lean front split')), receipt];
    log.push({design: d.id, pand: p.pandId, split, receipt});
  });
  return {measured, log};
}

/** The design id of each plot of a compiled intent: its type, or `own-<pand6>` for an own design and its sameAs followers. */
export const designOfIntent = (intent: BlockFaceIntent) => (p: string) => {
  const h: any = intent.houses.find(x => x.pandId === p);
  return h?.type?.type ?? (h?.design ? `own-${p.slice(-6)}` : `own-${String(h?.sameAs ?? p).slice(-6)}`);
};

if (process.argv[1]?.endsWith('lean/windowSize.ts')) {
  const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, dir = arg('dir')!;
  const strip = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'strip.json'), 'utf8'));
  const raw = await readRaw(arg('strip') ?? path.join('staging/block-face', face, 'strip.jpg'));
  const fc = JSON.parse(fs.readFileSync(path.join(dir, 'review', 'facade-compare.json'), 'utf8'));
  const intent = JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8')) as BlockFaceIntent;
  // --split-all: read every multi-front plot as a measured split (FRONT_SPLIT.groupM), as the run does after measureSplits.
  const measured = process.argv.includes('--split-all') ? new Map<string, number>(fc.map((x: any, i: number) => (x?.fronts?.length ?? 0) > 1 ? [strip.spans[i].pandId, FRONT_SPLIT.groupM] as [string, number] : null).filter((x: any) => x)) : undefined;
  const rs = frontReadings(raw, {spans: strip.spans, ppm: strip.pixelsPerMetre, heightM: strip.heightM, fc, intent, designOf: designOfIntent(intent), ...(measured ? {measured} : {})});
  const f = (w: WindowsReading | null) => w ? `w${w.windowM} n${w.count} h ${w.storeys.map(s => s ? `${s.storey}:${s.heightShare}/${s.headShare}` : '-').join(' ')}` : '-';
  if (!process.argv.includes('--quiet')) for (const r of rs) console.log(`${r.pandId.slice(-6)} ${r.design}#${r.front} ${r.widthM} m\n   strip ${f(r.strip)}\n   drawn ${f(r.drawn)}`);
  for (const c of windowSizeCheck(rs)) console.log(`${c.pass ? 'ok  ' : 'FAIL'} ${c.detail}`);
}
