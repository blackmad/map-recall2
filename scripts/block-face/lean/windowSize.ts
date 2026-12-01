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
import {clusterOpen, drawnWindows, storeyBands, stripWindows, windowSizeCheck, type FrontWindowReading, type WindowsReading} from '../../../src/canalRecall/blockFace/lean/windowSize.ts';
import {houseIntents, type BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';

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
function stripSpan(raw: Raw, px: [number, number], ppm: number, heightM: number, bands: ReturnType<typeof storeyBands>): WindowsReading | null {
  if (!bands.length || px[1] - px[0] < 1.5 * ppm) return null;
  const top = bands.at(-1)!.band[1], widthM = (px[1] - px[0]) / ppm;
  try {
    const m = measureFacade({image: spanImage(raw, px, ppm, heightM), box: {u0: 0, u1: widthM, v0: 0, v1: top}, lines: [0, ...bands.map(b => b.band[0]), top], groundBandM: bands[0].band[0]});
    if (!m.clusterMask || !m.wall.cells) return null;
    return stripWindows({open: clusterOpen(m.clusterMask), cols: m.cols, rows: m.rows, cell: m.cell, topM: top, bands});
  } catch { return null; }
}

/**
 * Every plot front's strip and drawn windows. `fc` is the round's facade-compare (per plot: `fronts` with t0/t1, storey
 * heights and ground storeys; `openings.glazed` from 0.05 m into the span); `intent` the compiled block-face intent (its
 * resolved fronts give each front's kit storeys); `designOf` the plot's design id.
 */
export function frontReadings(raw: Raw, a: {spans: {pandId: string; px: [number, number]}[]; ppm: number; heightM: number; fc: any[]; intent: BlockFaceIntent; designOf: (pandId: string) => string}): FrontWindowReading[] {
  const houses = houseIntents(a.intent), out: FrontWindowReading[] = [];
  a.spans.forEach((s, i) => {
    const f = a.fc[i], fronts: any[] = f?.fronts ?? [], hf = houses[i]?.fronts ?? [];
    const px: [number, number] = [Math.max(0, s.px[0]), Math.min(raw.width, s.px[1])];
    const spanM = (px[1] - px[0]) / a.ppm;
    const glazed = (f?.openings?.glazed ?? []).map((o: any) => ({...o, t0: o.t0 + 0.05, t1: o.t1 + 0.05}));
    fronts.forEach((fr, k) => {
      const t0 = Math.max(0, fr.t0 + 0.05), t1 = Math.min(spanM, fr.t1 + 0.05);
      if (t1 - t0 < 1.5) return;
      const bands = storeyBands(fr.storeyHeightsM, fr.groundStoreys, (hf[k] as any)?.storeys);
      const sub: [number, number] = [px[0] + Math.round(t0 * a.ppm), px[0] + Math.round(t1 * a.ppm)];
      // Drawn openings in span metres; the strip reading in the front's own metres from t0: shift the drawn ones.
      const drawn = drawnWindows(glazed.map((o: any) => ({...o, t0: o.t0 - t0, t1: o.t1 - t0})), bands, [0, t1 - t0]);
      // A multi-front design (schuyt-18-34 237370: four fronts at equal shares of a 16.8 m block) is cut into fronts by
      // the design's shares, not by the photo's: the strip's windows of a share need not be that front's, so it is not read.
      const multi = fronts.length > 1;
      out.push({pandId: s.pandId, design: a.designOf(s.pandId), front: k, widthM: +(t1 - t0).toFixed(2), strip: multi ? null : stripSpan(raw, sub, a.ppm, a.heightM, bands), drawn,
        ...(multi ? {unread: `one of ${fronts.length} fronts cut by the design's shares, not the photo's`} : {})});
    });
  });
  return out;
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
  const rs = frontReadings(raw, {spans: strip.spans, ppm: strip.pixelsPerMetre, heightM: strip.heightM, fc, intent, designOf: designOfIntent(intent)});
  const f = (w: WindowsReading | null) => w ? `w${w.windowM} n${w.count} h ${w.storeys.map(s => s ? `${s.storey}:${s.heightShare}/${s.headShare}` : '-').join(' ')}` : '-';
  if (!process.argv.includes('--quiet')) for (const r of rs) console.log(`${r.pandId.slice(-6)} ${r.design}#${r.front} ${r.widthM} m\n   strip ${f(r.strip)}\n   drawn ${f(r.drawn)}`);
  for (const c of windowSizeCheck(rs)) console.log(`${c.pass ? 'ok  ' : 'FAIL'} ${c.detail}`);
}
