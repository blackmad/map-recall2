/**
 * Lean faces Round C 1: the strip's opening profile per plot, the I/O of src/canalRecall/blockFace/lean/storeyRows.ts.
 *
 *   node --import tsx scripts/block-face/lean/storeyRows.ts --face=<id> [--dir=<round dir with report.json>]   (prints each plot's read)
 */
import fs from 'node:fs';
import path from 'node:path';
import {readRaw, type Raw} from './windowSize.ts';
import {readStoreys, settleStoreyRows, STOREY_ROWS, type StoreyProfile, type StoreyRead} from '../../../src/canalRecall/blockFace/lean/storeyRows.ts';
import {plotRows} from './openingRows.ts';
import type {FaceDesigns} from '../../../src/canalRecall/blockFace/lean/designs.ts';

/** Busy pixels (window frames, glass, reveals): a strong horizontal luma step; foliage and no-data grey unread. */
/** A pixel is busy when the luma step across it is over `edge` x the wall's luma (at least 40); calibrated on 46 Round A faces. */
export const PROFILE = {edge: 0.2, wallQuantile: 0.4, edgeShare: 0.08, minUsable: 0.4} as const;

export function plotProfile(raw: Raw, px: [number, number], ppm: number, eavesM: number, c = PROFILE): StoreyProfile {
  const H = raw.height / ppm, cell = STOREY_ROWS.cell, m = Math.round(c.edgeShare * (px[1] - px[0]));
  const x0 = Math.max(0, px[0] + m), x1 = Math.min(raw.width, px[1] - m);
  const at = (x: number, y: number) => { const o = (y * raw.width + x) * 3; return [raw.rgb[o], raw.rgb[o + 1], raw.rgb[o + 2]]; };
  const unread = (r: number, g: number, b: number) => { const ch = Math.max(r, g, b) - Math.min(r, g, b); return (ch > 50 && g >= r * 0.9 && g > b * 1.2) || (ch < 6 && Math.abs(r - 128) < 8); };
  const ls: number[] = [];
  for (let y = Math.max(0, Math.round((H - eavesM + 0.5) * ppm)); y < Math.round((H - 1) * ppm); y += 2) for (let x = x0; x < x1; x += 2) {
    const [r, g, b] = at(x, y);
    if (!unread(r, g, b)) ls.push(0.2126 * r + 0.7152 * g + 0.0722 * b);
  }
  ls.sort((a, b) => a - b);
  const wl = ls.length ? ls[Math.round((ls.length - 1) * c.wallQuantile)] : 100;
  const share: number[] = [];
  for (let v = 0; v < eavesM; v += cell) {
    let open = 0, n = 0, all = 0;
    for (let y = Math.max(0, Math.round((H - v - cell) * ppm)); y < Math.min(raw.height, Math.round((H - v) * ppm)); y++) for (let x = x0; x < x1; x++) {
      const [r, g, b] = at(x, y); all++;
      if (unread(r, g, b)) continue;
      n++;
      if (x < 1 || x + 1 >= raw.width) continue;
      const [r1, g1, b1] = at(x - 1, y), [r2, g2, b2] = at(x + 1, y);
      const l1 = 0.2126 * r1 + 0.7152 * g1 + 0.0722 * b1, l2 = 0.2126 * r2 + 0.7152 * g2 + 0.0722 * b2;
      if (Math.abs(l2 - l1) > c.edge * Math.max(40, wl)) open++;
    }
    share.push(all && n / all >= c.minUsable ? open / n : NaN);
  }
  // Normalised to the profile's p90 (edge density varies with light and distance): a band reads its share of the busiest rows.
  const fin = share.filter(Number.isFinite).sort((a, b) => a - b), p90 = fin.length ? fin[Math.floor(0.9 * (fin.length - 1))] : 0;
  return {share: p90 > 0 ? share.map(v => Number.isFinite(v) ? Math.min(1, v / p90) : v) : share, cell};
}

/** Each plot's read under its drawn cornice line; `souterrain` plots (their design draws one) may have a tall ground. */
export function storeyReads(raw: Raw, a: {plots: {pandId: string; px: [number, number]; eavesM: number; souterrain?: boolean}[]; ppm: number}): Map<string, StoreyRead> {
  return new Map(a.plots.map(p => [p.pandId, readStoreys(plotProfile(raw, p.px, a.ppm, p.eavesM), p.eavesM, !!p.souterrain)]));
}

/** Does a design draw a souterrain or a basement under its ground storey (a raised ground floor over a stoop). */
export function designSouterrain(fd: FaceDesigns, design: string): boolean {
  const d = fd.designs.find(x => x.id === design);
  return !!d && (d.design ? d.design.fronts as unknown as Record<string, unknown>[] : Object.values(d.type?.grounds ?? {}) as Record<string, unknown>[]).some(g => (g.souterrain === true || (typeof g.basement === 'string' && g.basement !== 'none')) && g.basement !== 'none');
}

/** The storey-rows settle on a compiled round: reads under each plot's drawn eaves (report.json perPand), then settles. */
export function storeyRowsFromRound(raw: Raw, a: {plots: {pandId: string; px: [number, number]; storeys: {bag: number | null; strip: number | null}; roofMaxM?: number | null; eavesM: number}[]; ppm: number; fd: FaceDesigns; report: any}) {
  const drawn = new Map<string, number>((a.report.perPand ?? []).map((p: any) => [p.pand, p.eavesM]));
  const reads = storeyReads(raw, {ppm: a.ppm, plots: a.plots.filter(p => drawn.has(p.pandId)).map(p => ({pandId: p.pandId, px: p.px, eavesM: drawn.get(p.pandId)!,
    souterrain: designSouterrain(a.fd, a.fd.plots.find(x => x.pandId === p.pandId)?.design ?? '') || !!plotRows(raw, p.px, a.ppm, drawn.get(p.pandId)!)?.souterrain}))});
  const facts = new Map(a.plots.map(p => [p.pandId, {bag: p.storeys.bag, strip: p.storeys.strip, roofOverEavesM: typeof p.roofMaxM === 'number' ? +(p.roofMaxM - p.eavesM).toFixed(2) : null}]));
  return {reads, settled: settleStoreyRows(a.fd, reads, facts)};
}

if (process.argv[1]?.endsWith('lean/storeyRows.ts')) {
  const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, dir = arg('dir') ?? path.join('artifacts/lean-faces', face);
  const strip = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'strip.json'), 'utf8'));
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  const raw = await readRaw(path.join('staging/block-face', face, 'strip.jpg'));
  const eaves = new Map((report.perPand ?? []).map((p: any) => [p.pand, p.eavesM]));
  for (const s of strip.spans) {
    const e = eaves.get(s.pandId) as number | undefined;
    if (!e) { console.log(`${s.pandId.slice(-6)}: no drawn eaves`); continue; }
    const r = readStoreys(plotProfile(raw, s.px, strip.pixelsPerMetre, e), e);
    const drawn = (report.perPand.find((p: any) => p.pand === s.pandId)?.storeyHeightsM ?? []).length;
    console.log(`${s.pandId.slice(-6)} eaves ${e.toFixed(2)} drawn ${drawn}: strip ${r.storeys ?? '-'} ${JSON.stringify(r.best)} vs ${JSON.stringify(r.runnerUp)} ${r.why ?? ''}`);
  }
}
