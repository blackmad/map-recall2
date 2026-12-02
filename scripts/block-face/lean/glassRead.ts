/**
 * Lean faces, glass read I/O (src/canalRecall/blockFace/lean/glassRead.ts): per design front, the median colour inside
 * the strip's own window cells (the round's window readings: runs x storey sill..head, 0.15 m inset) and of the pier
 * wall beside them.
 */
import {type GlassRead, type Rgb} from '../../../src/canalRecall/blockFace/lean/glassRead.ts';
import type {FrontWindowReading} from '../../../src/canalRecall/blockFace/lean/windowSize.ts';
import type {FaceDesigns} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import type {Raw} from './windowSize.ts';

const med = (v: Rgb[]): Rgb => { const m = (k: 0 | 1 | 2) => { const s = v.map(x => x[k]).sort((a, b) => a - b); return s[s.length >> 1]; }; return [m(0), m(1), m(2)]; };

export function glassReads(raw: Raw, a: {plots: {pandId: string; px: [number, number]}[]; ppm: number; fc: any[]; windows: FrontWindowReading[]; fd: FaceDesigns}): GlassRead[] {
  const H = raw.height / a.ppm, acc = new Map<string, {design: string; front: number; glass: Rgb[]; wall: Rgb[]; windows: number}>();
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
    const key = `${plot.design}#${w.front}`, e = acc.get(key) ?? {design: plot.design, front: w.front, glass: [], wall: [], windows: 0};
    for (const s of w.strip.storeys) {
      if (!s || s.storey <= 0) continue;
      for (const [x0, x1] of w.strip.runsM) {
        let n = 0;
        for (let x = x0 + 0.15; x < x1 - 0.15; x += 0.05) for (let y = s.sillM + 0.15; y < s.headM - 0.15; y += 0.05) { const c = at(x, y); if (c) { e.glass.push(c); n++; } }
        if (n) e.windows++;
        for (const x of [x0 - 0.3, x1 + 0.3]) for (let y = s.sillM; y < s.headM; y += 0.1) { const c = at(x, y); if (c) e.wall.push(c); }
      }
    }
    acc.set(key, e);
  }
  return [...acc.values()].filter(e => e.glass.length).map(e => ({design: e.design, front: e.front, glass: med(e.glass), wall: e.wall.length ? med(e.wall) : null, samples: e.glass.length, windows: e.windows}));
}
