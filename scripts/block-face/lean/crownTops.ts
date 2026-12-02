/**
 * Lean faces, crown top I/O (src/canalRecall/blockFace/lean/crownHalves.ts, Round A 8): the strip's wall top over a
 * plot pair's party wall and over each crown's apex. A column's wall top is the first row, from the strip top down, under
 * which `runM` of rows are mostly not sky (blown white, unsaturated); thin branches against the sky do not end it. Each
 * read is the median over columns ±`bandM` around the x.
 */
import type {CrownTopRead} from '../../../src/canalRecall/blockFace/lean/crownHalves.ts';
import type {Raw} from './windowSize.ts';

const T = {skyLuma: 212, skySpread: 40, runM: 0.3, solid: 0.8, bandM: 0.12} as const;

export function crownTopReader(raw: Raw, a: {plots: {px: [number, number]}[]; ppm: number}): CrownTopRead {
  const H = raw.height / a.ppm, run = Math.round(T.runM * a.ppm);
  const sky = (x: number, y: number) => {
    const o = (y * raw.width + x) * 3, r = raw.rgb[o], g = raw.rgb[o + 1], b = raw.rgb[o + 2];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b >= T.skyLuma && Math.max(r, g, b) - Math.min(r, g, b) < T.skySpread;
  };
  const colTop = (x: number): number | null => {
    if (x < 0 || x >= raw.width) return null;
    for (let y = 0; y + run < raw.height; y++) {
      if (sky(x, y)) continue;
      let solid = 0;
      for (let k = 0; k < run; k++) if (!sky(x, y + k)) solid++;
      if (solid >= T.solid * run) return H - y / a.ppm;
    }
    return null;
  };
  const topAt = (xPx: number): number | null => {
    const b = Math.round(T.bandM * a.ppm), v: number[] = [];
    for (let x = Math.round(xPx) - b; x <= Math.round(xPx) + b; x += 2) { const t = colTop(x); if (t !== null) v.push(t); }
    if (v.length < 3) return null;
    v.sort((p, q) => p - q);
    return v[v.length >> 1];
  };
  return (i, ca, cb) => {
    const pa = a.plots[i]?.px, pb = a.plots[i + 1]?.px;
    if (!pa || !pb) return null;
    const at = (px: [number, number], s: number) => px[0] + s * (px[1] - px[0]);
    const party = topAt((pa[1] + pb[0]) / 2), ta = topAt(at(pa, (ca.from + ca.to) / 2)), tb = topAt(at(pb, (cb.from + cb.to) / 2));
    return party === null || ta === null || tb === null ? null : {party, a: ta, b: tb};
  };
}
