/**
 * Lean faces, frame read I/O (src/canalRecall/blockFace/lean/frameRead.ts): per design front, a wall-to-glass profile across
 * both sides of every strip window cell (the round's window readings), at rows through the storey's sill..head.
 */
import {frameOnProfile, type FrameRead, type Rgb} from '../../../src/canalRecall/blockFace/lean/frameRead.ts';
import type {FrontWindowReading} from '../../../src/canalRecall/blockFace/lean/windowSize.ts';
import type {FaceDesigns} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import type {Raw} from './windowSize.ts';

/** Profile: from `wallM` outside the run edge to `glassM` inside it; wall and glass ends `endM` long. */
const P = {wallM: 0.3, glassM: 0.35, endM: 0.12} as const;

export function frameReads(raw: Raw, a: {plots: {pandId: string; px: [number, number]}[]; ppm: number; fc: any[]; windows: FrontWindowReading[]; fd: FaceDesigns}): FrameRead[] {
  const H = raw.height / a.ppm, acc = new Map<string, FrameRead>();
  for (const w of a.windows) {
    const i = a.plots.findIndex(p => p.pandId === w.pandId), plot = a.fd.plots[i];
    if (i < 0 || !w.strip || !plot) continue;
    const px = a.plots[i].px, t0 = Math.max(0, (a.fc[i]?.fronts?.[w.front]?.t0 ?? 0) + 0.05);
    const at = (xM: number, yM: number): Rgb | null => {
      const x = Math.round(px[0] + (t0 + xM) * a.ppm), y = Math.round((H - yM) * a.ppm);
      if (x < px[0] || x >= px[1] || y < 0 || y >= raw.height) return null;
      const o = (y * raw.width + x) * 3, c: Rgb = [raw.rgb[o], raw.rgb[o + 1], raw.rgb[o + 2]];
      return c[0] + c[1] + c[2] < 15 ? null : c;
    };
    const key = `${plot.design}#${w.front}`, e = acc.get(key) ?? {design: plot.design, front: w.front, windows: []};
    const step = 1 / a.ppm, n = (m: number) => Math.max(2, Math.round(m * a.ppm));
    for (const s of w.strip.storeys) {
      if (!s || s.storey <= 0 || s.headM - s.sillM < 0.8) continue;
      for (const [x0, x1] of w.strip.runsM) {
        if (x1 - x0 < 0.6) continue;
        for (const [edge, dir] of [[x0, 1], [x1, -1]] as const) {
          // One profile per window side: the per-column median over rows through the middle of the window.
          const cols: Rgb[] = [];
          for (let x = -P.wallM; x <= P.glassM + 1e-9; x += step) {
            const col: Rgb[] = [];
            for (let y = s.sillM + 0.3; y < s.headM - 0.3; y += 0.1) { const c = at(edge + dir * x, y); if (c) col.push(c); }
            if (col.length < 3) { cols.length = 0; break; }
            const m = (k: 0 | 1 | 2) => { const v = col.map(c => c[k]).sort((p, q) => p - q); return v[v.length >> 1]; };
            cols.push([m(0), m(1), m(2)]);
          }
          if (cols.length) e.windows.push(frameOnProfile(cols, n(P.endM), n(P.endM)));
        }
      }
    }
    acc.set(key, e);
  }
  return [...acc.values()].filter(e => e.windows.length);
}
