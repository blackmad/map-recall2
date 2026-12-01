/**
 * Lean faces, window rows from the strip foot: the I/O of src/canalRecall/blockFace/lean/openingRows.ts (the reading)
 * and souterrain.ts (the settlement and the check). Per plot, the strip span's colour-cluster grid (windowSize.ts
 * `spanGrid`, white frames counted) over storey bands of about 3.2 m, read from the foot to the plot's eaves.
 *
 *   node --import tsx scripts/block-face/lean/openingRows.ts --face=<id> [--dir=<round dir>]   (prints the readings, and the check on a round)
 */
import fs from 'node:fs';
import path from 'node:path';
import {readRaw, spanGrid, type Raw} from './windowSize.ts';
import {designRows, readOpeningRows, wallLuma, type DesignRows, type OpeningRows} from '../../../src/canalRecall/blockFace/lean/openingRows.ts';
import {classifyPixel} from '../../../src/canalRecall/blockFace/stripPalette.ts';
import {isLeaf} from '../../../src/canalRecall/buildingRecipe/measureFacade.ts';
import {settleSouterrain, souterrainCheck, type DrawnGround, type DrawnSouterrain, type SouterrainSettlement} from '../../../src/canalRecall/blockFace/lean/souterrain.ts';
import type {FaceDesigns} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import {flatRoofFromSky, skyBand, skyOverCornice} from '../../../src/canalRecall/blockFace/lean/skyRoof.ts';
import {houseIntents, type BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';

const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };

/** One plot's rows: its strip span [px0, px1) read up to `eavesM`. */
export function plotRows(raw: Raw, px: [number, number], ppm: number, eavesM: number): OpeningRows | null {
  const n = Math.max(2, Math.round(eavesM / 3.2)), h = eavesM / n;
  const bands = Array.from({length: n - 1}, (_, k) => ({storey: k + 1, band: [(k + 1) * h, (k + 2) * h] as [number, number]}));
  const x: [number, number] = [Math.max(0, px[0]), Math.min(raw.width, px[1])];
  const g = spanGrid(raw, x, ppm, raw.height / ppm, bands, true, eavesM);
  const r = g ? readOpeningRows(g, eavesM) : null;
  if (r?.souterrain) {
    // The souterrain wall (0.3 m over the street to its floor line) against the upper wall (over the bel-etage to under the eaves).
    const img = {rgb: raw.rgb, width: raw.width, height: raw.height, ppm, topM: raw.height / ppm, x0: x[0], x1: x[1]};
    const skip = (rr: number, gg: number, bb: number) => classifyPixel([rr, gg, bb]) === 'void' || isLeaf(rr, gg, bb);
    const low = wallLuma(img, r.columnsM, 0.3, r.souterrain.floorM, skip), up = wallLuma(img, r.columnsM, r.rows[1].headM + 0.3, eavesM - 0.6, skip);
    if (Number.isFinite(low) && Number.isFinite(up) && up > 0) r.souterrainWall = +(low / up).toFixed(2);
  }
  return r;
}

export interface FaceRows { plots: {pandId: string; design: string; rows: OpeningRows | null}[]; designs: DesignRows[] }

/** Every plot's rows and the per-design consensus. */
export function faceRows(raw: Raw, a: {plots: {pandId: string; px: [number, number]; eavesM: number}[]; ppm: number; designOf: (pandId: string) => string}): FaceRows {
  const plots = a.plots.map(p => ({pandId: p.pandId, design: a.designOf(p.pandId), rows: plotRows(raw, p.px, a.ppm, p.eavesM)}));
  const designs = [...new Set(plots.map(p => p.design))].map(d => designRows(d, plots.filter(p => p.design === d).map(p => p.rows)));
  return {plots, designs};
}

/** Per design: the median bel-etage sill of its plots that read a souterrain. */
export function belSills(fr: FaceRows): Map<string, number> {
  const out = new Map<string, number>();
  for (const d of fr.designs) {
    const s = fr.plots.filter(p => p.design === d.design && p.rows?.souterrain).map(p => p.rows!.rows[1].sillM);
    if (s.length) out.set(d.design, median(s));
  }
  return out;
}

/** Per design, the drawn ground storey's top (basement + ground) and the compiled eaves, medians over its plots. */
export function drawnGrounds(fc: any[], report: any, plots: {pandId: string; design: string}[]): Map<string, DrawnGround> {
  const per = new Map<string, {top: number[]; eaves: number[]}>();
  plots.forEach((p, i) => {
    const f = fc[i]?.fronts?.[0], pp = (report.perPand ?? []).find((x: any) => x.pand === p.pandId || p.pandId.endsWith(x.pand));
    if (!f || !pp) return;
    const top = (f.storeyHeightsM as number[]).slice(0, f.groundStoreys).reduce((s, h) => s + h, 0);
    const e = per.get(p.design) ?? {top: [], eaves: []};
    e.top.push(top); e.eaves.push(pp.eavesM);
    per.set(p.design, e);
  });
  return new Map([...per].map(([d, e]) => [d, {groundTopM: +median(e.top).toFixed(2), eavesM: +median(e.eaves).toFixed(2)}]));
}

/** Per plot, whether its resolved first front draws a souterrain, and the compiled basement height (null: no basement). */
export function drawnSouterrains(intent: BlockFaceIntent, report: any, plots: {pandId: string; design: string}[]): DrawnSouterrain[] {
  const houses = houseIntents(intent);
  return plots.map((p, i) => {
    const f = (houses[i]?.fronts?.[0] ?? {}) as {souterrain?: boolean; basement?: string; storeys?: number; basementDoor?: number};
    const pp = (report.perPand ?? []).find((x: any) => x.pand === p.pandId || p.pandId.endsWith(x.pand));
    const sh: number[] = pp?.fronts?.[0]?.storeyHeightsM ?? pp?.storeyHeightsM ?? [];
    const basement = f.basement && f.basement !== 'none' && sh.length > (f.storeys ?? sh.length) ? sh[0] : null;
    return {pandId: p.pandId, design: p.design, souterrain: f.souterrain === true && !!basement, basementM: basement, ...(f.basementDoor !== undefined ? {baseDoor: true} : {})};
  });
}

export {souterrainCheck};

/**
 * Settle the souterrain of every design of `fd` from a compiled round: the strip rows per plot (designs by `fd`'s plots),
 * the round's facade-compare (`fc`) and compile report for what the model draws. Mutates `fd`.
 */
export function settleFromRound(raw: Raw, a: {plots: {pandId: string; px: [number, number]; eavesM: number}[]; ppm: number; fd: FaceDesigns; fc: any[]; report: any}): {settled: SouterrainSettlement[]; rows: FaceRows} {
  const designOf = (p: string) => a.fd.plots.find(x => x.pandId === p)?.design ?? '?';
  const rows = faceRows(raw, {plots: a.plots, ppm: a.ppm, designOf});
  const settled = settleSouterrain(a.fd, new Map(rows.designs.map(d => [d.design, d])), drawnGrounds(a.fc, a.report, rows.plots), belSills(rows));
  return {settled, rows};
}

if (process.argv[1]?.endsWith('lean/openingRows.ts')) {
  const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, dir = arg('dir');
  const strip = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'strip.json'), 'utf8'));
  const raw = await readRaw(path.join('staging/block-face', face, 'strip.jpg'));
  const sc = dir && fs.existsSync(path.join(dir, 'self-check.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'self-check.json'), 'utf8')) : null;
  const eavesOf = (p: string) => sc?.readings?.find((r: any) => r.pandId === p)?.stripEavesM ?? JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'pands', p, 'facts.json'), 'utf8')).fronts[0].eavesM;
  const designOf = (p: string) => sc?.readings?.find((r: any) => r.pandId === p)?.design ?? '?';
  const fr = faceRows(raw, {plots: strip.spans.map((s: any) => ({pandId: s.pandId, px: s.px, eavesM: eavesOf(s.pandId)})), ppm: strip.pixelsPerMetre, designOf});
  for (const p of fr.plots) console.log(`${p.pandId.slice(-6)} ${p.design}: ${p.rows ? `rows ${p.rows.rows.map(r => `${r.sillM}-${r.headM}`).join(' ')}; ${p.rows.vote}${p.rows.souterrain ? ` floor ${p.rows.souterrain.floorM}` : ` (${p.rows.why})`}` : 'unread'}`);
  for (const d of fr.designs) console.log(`  ${JSON.stringify(d)}`);
  if (dir) {
    const intent = JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8')), report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
    for (const c of souterrainCheck(fr.designs, drawnSouterrains(intent, report, fr.plots))) console.log(`${c.pass ? 'ok  ' : 'FAIL'} ${c.design}: ${c.detail}`);
  }
}

/**
 * The roof over a plain cornice (skyRoof.ts): each plot's strip band over its eaves, and `roof.form: flat` on the designs
 * whose plots all show sky there and whose front read names a flat roof. Mutates `fd`; returns the receipts.
 */
export function skyRoofFromStrip(raw: Raw, a: {plots: {pandId: string; px: [number, number]; eavesM: number}[]; ppm: number; fd: FaceDesigns; notes: ReadonlyMap<string, string> | 'sky'}): {design: string; receipt: string}[] {
  const img = {rgb: raw.rgb, width: raw.width, height: raw.height, ppm: a.ppm, topM: raw.height / a.ppm};
  const bands = a.plots.map(p => ({pandId: p.pandId, ...skyBand(img, p.px[0], p.px[1], p.eavesM, isLeaf)}));
  return flatRoofFromSky(a.fd, bands, a.notes);
}

/** The plots (1-based) whose strip shows sky directly above the cornice: the revise prompt's low-roof ask (skyOverCornice). */
export function skyPlotsFromStrip(raw: Raw, a: {plots: {px: [number, number]; eavesM: number}[]; ppm: number}): number[] {
  const img = {rgb: raw.rgb, width: raw.width, height: raw.height, ppm: a.ppm, topM: raw.height / a.ppm};
  return skyOverCornice(a.plots.map(p => skyBand(img, p.px[0], p.px[1], p.eavesM, isLeaf)));
}

/** Whether any design draws a souterrain (the foot read's gate: a face without one keeps its entrances). */
export function hasSouterrain(fd: FaceDesigns): boolean {
  return fd.designs.some(d => (d.design ? d.design.fronts as unknown as Record<string, unknown>[] : Object.values(d.type?.grounds ?? {}) as Record<string, unknown>[]).some(g => g.souterrain === true && g.basement !== 'none'));
}
