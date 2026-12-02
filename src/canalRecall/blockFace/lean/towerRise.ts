/**
 * Round 15 (hofmeyr-2-14 077463): a tower over some bays of a flat front rises to the photo's roof top, not to a
 * guessed whole storey. The author wrote `tower.rise: 1` (storeys); over the 13 m body that drew the tower to 16.0 m
 * under a photo top of 15.0 m (roof-over-sky +0.99 m), and its stock light was one small centred window where the photo
 * shows the window columns carried up. The settle reads the photo's top over the tower's own bays (faceDefects
 * photoTopM) and sets `rise` from it; a tower rising at least `lightsFrom` storeys whose lights are unstated takes one
 * light per axis (`lights: per-axis`, an existing value), sized to fit under its top. Pure; mutates the design it is given.
 */
import {photoTopM} from './faceDefects.ts';

export const TOWER_RISE = {minRiseM: 1.0, settleStoreys: 0.15, lightsFrom: 0.5, lightSill: 0.1, topGapM: 0.25} as const;

export interface TowerFront { bays?: number; bayWidths?: number[]; storeyHeights?: number[]; tower?: {bays?: {from: number; to: number}; rise: number; lights?: string; lightRise?: number; lightSill?: number; corner?: unknown} }
type Img = {rgb: ArrayLike<number>; width: number; height: number};

/** The tower's pixel span inside its plot: its bays' share of the front (bayWidths when stated, else equal bays). */
export function towerSpanPx(f: TowerFront, px: [number, number]): [number, number] | null {
  const t = f.tower?.bays, n = f.bayWidths?.length ?? f.bays;
  if (!t || !n || t.from < 0 || t.to >= n || t.to < t.from) return null;
  const w = f.bayWidths ?? Array.from({length: n}, () => 1), sum = w.reduce((a, b) => a + b, 0);
  const at = (k: number) => w.slice(0, k).reduce((a, b) => a + b, 0) / sum;
  return [px[0] + at(t.from) * (px[1] - px[0]), px[0] + at(t.to + 1) * (px[1] - px[0])];
}

/** Settle one front's tower rise from the strip; returns a receipt, or null when nothing changed. */
export function settleTowerRise(f: TowerFront, a: {img: Img; px: [number, number]; ppm: number; eavesM: number}, r = TOWER_RISE): string | null {
  if (!f.tower?.bays || f.tower.corner) return null;
  const span = towerSpanPx(f, a.px);
  if (!span) return null;
  const top = photoTopM(a.img, span, a.ppm);
  const storey = f.storeyHeights?.length ? f.storeyHeights[f.storeyHeights.length - 1] : 3;
  if (top === null || top - a.eavesM < r.minRiseM || !(storey > 0)) return null;
  const rise = +Math.min(3, Math.max(0.5, (top - a.eavesM) / storey)).toFixed(2), was = f.tower.rise;
  const notes: string[] = [];
  if (Math.abs(rise - was) >= r.settleStoreys) { f.tower.rise = rise; notes.push(`rise ${was} -> ${rise} storeys (photo top ${top} m over the ${a.eavesM} m eaves)`); }
  if (f.tower.lights === undefined && f.tower.rise >= r.lightsFrom) {
    const riseM = f.tower.rise * storey, lightRise = +Math.min(0.5, (riseM - r.lightSill * storey - r.topGapM) / storey).toFixed(2);
    if (lightRise > 0.2) { f.tower.lights = 'per-axis'; f.tower.lightSill = r.lightSill; f.tower.lightRise = lightRise; notes.push(`one light per axis (sill ${r.lightSill}, rise ${lightRise} storey)`); }
  }
  return notes.length ? `tower over bays ${f.tower.bays.from}-${f.tower.bays.to}: ${notes.join('; ')}` : null;
}

/** Every own design of the face with a tower over bays, settled on its first plot (the lean run's designs). */
export function settleTowerRises(designs: {id: string; design?: {fronts: unknown[]}}[], plots: {design: string; pandId: string}[], strip: {img: Img; ppm: number; plots: {pandId: string; px: [number, number]; eavesM: number}[]}): {design: string; receipt: string}[] {
  const out: {design: string; receipt: string}[] = [];
  for (const d of designs) {
    const f = d.design?.fronts?.[0] as TowerFront | undefined, first = plots.find(p => p.design === d.id), sp = first && strip.plots.find(p => p.pandId === first.pandId);
    if (!f?.tower?.bays || !sp) continue;
    const receipt = settleTowerRise(f, {img: strip.img, px: sp.px, ppm: strip.ppm, eavesM: sp.eavesM});
    if (receipt) out.push({design: d.id, receipt});
  }
  return out;
}
