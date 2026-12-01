/**
 * Lean faces, a design's wall relative to its neighbours (David 2026-12-01 on koninginneweg-5-13: plots 4-5 "too orange";
 * the front read named them red-orange, the strip shows their brick as dark as plots 2-3's red-brown). facade-compare's
 * per-plot photo/model colours carry the photo's cast (that face reads every plot 18-31 degrees off in hue), so a plot's
 * own photo colour is no target. The cast is shared by the face: per channel, the linear photo/model ratio of a design
 * (median over its plots) over the face's median ratio cancels it. A design whose relative ratio is off by more than
 * `maxOff` in a channel takes its brick scaled per channel by that relative ratio, so its wall stands to its neighbours'
 * as in the photo. Pure.
 */

export const WALL_RELATIVE = {
  /** A design is moved when a channel's relative ratio is outside [1/maxOff, maxOff]. */
  maxOff: 1.2,
  /** The face needs this many read plots over at least two designs. */
  minPlots: 3,
} as const;

const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const toS = (l: number) => { const v = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.max(0, l) ** (1 / 2.4) - 0.055; return Math.round(Math.max(0, Math.min(1, v)) * 255); };
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

export interface WallPair { pandId: string; design: string; photo: number[]; model: number[] }
export interface WallRelative { design: string; off: [number, number, number]; plots: string[]; receipt: string }

/** Per design, the channel scale that brings its wall in line with its neighbours' (only the designs that need one). */
export function relativeWalls(pairs: WallPair[], r = WALL_RELATIVE): WallRelative[] {
  const ok = pairs.filter(p => p.photo.length === 3 && p.model.length === 3 && p.model.every(v => v > 0));
  if (ok.length < r.minPlots || new Set(ok.map(p => p.design)).size < 2) return [];
  const ratio = (p: WallPair) => p.photo.map((v, c) => lin(v) / Math.max(1e-4, lin(p.model[c])));
  const face = [0, 1, 2].map(c => median(ok.map(p => ratio(p)[c])));
  const out: WallRelative[] = [];
  for (const d of [...new Set(ok.map(p => p.design))]) {
    const mine = ok.filter(p => p.design === d);
    const off = [0, 1, 2].map(c => +(median(mine.map(p => ratio(p)[c])) / face[c]).toFixed(3)) as [number, number, number];
    if (off.every(o => o <= r.maxOff && o >= 1 / r.maxOff)) continue;
    out.push({design: d, off, plots: mine.map(p => p.pandId),
      receipt: `lean wall relative (wallRelative.ts): photo/model linear ratio over the face median (${face.map(v => v.toFixed(2)).join('/')}) is ${off.join('/')} (R/G/B) on ${mine.map(p => p.pandId.slice(-6)).join(', ')}; brick scaled per channel so the wall stands to its neighbours as in the strip`});
  }
  return out;
}

/** A hex brick scaled per linear channel. */
export function scaleBrick(hex: string, off: readonly number[]): string {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return '#' + c.map((v, k) => toS(lin(v) * off[k]).toString(16).padStart(2, '0')).join('');
}
