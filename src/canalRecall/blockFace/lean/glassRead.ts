/**
 * Lean faces, the glass from the strip (Round A, David 2026-12-02 on the independent critique: glass reads as dark slots
 * on dark brick). In 37 of 44 measured strips (artifacts/face-r4/roundA/glass-measure.tsv) the window area reads lighter
 * than the wall (median glass luminance 1.27 x the wall's), while unmeasured glass takes the city look's dark blue-grey.
 * Where the author wrote no `glassTone`, each design front takes the strip's own: the median colour inside the strip's
 * window cells (windowSize.ts runs x storey sill..head, inset), with a receipt. `glassTone` keeps the glass material
 * (paneTint, tintSource measured). Pure: mutates `fd`, returns receipts.
 */
import type {FaceDesigns} from './designs.ts';

export const GLASS_READ = {
  /** Window-cell samples before a design front is settled. */
  minSamples: 200,
  /** Window cells read on the design's plots. */
  minWindows: 3,
} as const;

export type Rgb = [number, number, number];
export interface GlassRead { design: string; front: number; glass: Rgb; wall: Rgb | null; samples: number; windows: number }
export interface GlassSettled { design: string; front: number; colour: string; receipt: string }

const hex = (c: Rgb) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const lum = (c: Rgb) => Math.round(0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]);

export function settleGlassTones(fd: FaceDesigns, reads: GlassRead[], r = GLASS_READ): GlassSettled[] {
  const out: GlassSettled[] = [];
  for (const rd of reads) {
    const d = fd.designs.find(x => x.id === rd.design);
    const fr = (d?.design ? d.design.fronts[rd.front] : rd.front === 0 ? d?.type?.body : undefined) as Record<string, any> | undefined;
    if (!d || !fr || fr.glassTone || rd.samples < r.minSamples || rd.windows < r.minWindows) continue;
    const colour = hex(rd.glass), tag = `${rd.design}${rd.front ? '#' + rd.front : ''}`;
    const evidence = `strip: median of ${rd.samples} samples in ${rd.windows} window cells, luminance ${lum(rd.glass)}${rd.wall ? ` against the wall's ${lum(rd.wall)}` : ''}`;
    fr.glassTone = {colour, evidence};
    const receipt = `lean glass read (glassRead.ts): ${tag} glassTone ${colour} (${evidence})`;
    const host = (d.design ?? d.type) as {notes?: string[]};
    host.notes = [...(host.notes ?? []).filter(n => !n.startsWith(`lean glass read (glassRead.ts): ${tag} `)), receipt];
    out.push({design: d.id, front: rd.front, colour, receipt});
  }
  return out;
}
