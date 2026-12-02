/**
 * Lean faces, the glass from the strip (Round A, David 2026-12-02 on the independent critique: glass reads as dark slots
 * on dark brick). In 37 of 44 measured strips (artifacts/face-r4/roundA/glass-measure.tsv) the window area reads lighter
 * than the wall (median glass luminance 1.27 x the wall's), while unmeasured glass takes the city look's dark blue-grey.
 * Where the author wrote no `glassTone`, each design front takes the strip's own: the median colour inside the strip's
 * window cells (windowSize.ts runs x storey sill..head, inset), with a receipt. `glassTone` keeps the glass material
 * (paneTint, tintSource measured). Pure: mutates `fd`, returns receipts.
 */
import type {FaceDesigns} from './designs.ts';
import {labOfHex} from './frontRead.ts';

export const GLASS_READ = {
  /** Window-cell samples before a design front is settled. */
  minSamples: 200,
  /** Window cells read on the design's plots. */
  minWindows: 3,
  /**
   * Round B (miereveld-1-13 own-154971: glassTone #edc6ae, luminance 205 against the wall's 206; its wall is #edc6ae
   * pale paint): a pane tint this close to the wall (CIE76 Delta E under 6, on the strip's wall or the design's palette wall) is
   * the wall read through the window cells, not glass; refused with a receipt.
   */
  wallDeltaE: 6,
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
    const wallHit = glassIsWall(colour, [rd.wall ? hex(rd.wall) : null, ...designWalls(d)], r.wallDeltaE);
    if (wallHit) {
      const host = (d.design ?? d.type) as {notes?: string[]};
      const receipt = `lean glass read (glassRead.ts): ${tag} glass ${colour} refused: it is the wall (${wallHit}), not glass; the stock glass stays`;
      host.notes = [...(host.notes ?? []).filter(n => !n.startsWith(`lean glass read (glassRead.ts): ${tag} `)), receipt];
      out.push({design: d.id, front: rd.front, colour: '', receipt});
      continue;
    }
    const evidence = `strip: median of ${rd.samples} samples in ${rd.windows} window cells, luminance ${lum(rd.glass)}${rd.wall ? ` against the wall's ${lum(rd.wall)}` : ''}`;
    fr.glassTone = {colour, evidence};
    const receipt = `lean glass read (glassRead.ts): ${tag} glassTone ${colour} (${evidence})`;
    const host = (d.design ?? d.type) as {notes?: string[]};
    host.notes = [...(host.notes ?? []).filter(n => !n.startsWith(`lean glass read (glassRead.ts): ${tag} `)), receipt];
    out.push({design: d.id, front: rd.front, colour, receipt});
  }
  return out;
}

const deltaE = (a: string, b: string) => { const x = labOfHex(a), y = labOfHex(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
/** The wall colours a design draws: its palette's brick (or paint) and its plots' overrides are not known here. */
function designWalls(d: FaceDesigns['designs'][number]): string[] {
  const pals = d.design ? [d.design.palette] : Object.values(d.type?.palettes ?? {});
  return pals.map(p => (p as unknown as Record<string, unknown> | undefined)?.brick).filter((v): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v));
}
/** Round B: which wall a pane tint equals (Delta E under `max`), or null. */
export function glassIsWall(glass: string, walls: (string | null | undefined)[], max: number = GLASS_READ.wallDeltaE): string | null {
  if (!/^#[0-9a-f]{6}$/i.test(glass)) return null;
  for (const w of walls) if (w && /^#[0-9a-f]{6}$/i.test(w)) { const e = deltaE(glass, w); if (e < max) return `${w}, Delta E ${e.toFixed(1)}`; }
  return null;
}
/**
 * Round B: a glassTone an author or a revise patch wrote equal to the wall is dropped (the guard the settle applies to
 * its own reads), with a receipt; plot palette overrides count as the wall too. Mutates `fd`.
 */
export function dropWallGlass(fd: FaceDesigns, r = GLASS_READ): string[] {
  const out: string[] = [];
  for (const d of fd.designs) {
    const fronts = (d.design ? d.design.fronts : d.type ? [d.type.body] : []) as Record<string, any>[];
    const walls = [...designWalls(d), ...fd.plots.filter(p => p.design === d.id).map(p => (p.placement?.paletteOverrides as Record<string, unknown> | undefined)?.brick as string | undefined)];
    fronts.forEach((fr, k) => {
      const g = fr?.glassTone?.colour;
      const hit = typeof g === 'string' ? glassIsWall(g, walls, r.wallDeltaE) : null;
      if (!hit) return;
      delete fr.glassTone;
      const receipt = `lean glass guard (glassRead.ts): ${d.id}${k ? '#' + k : ''} glassTone ${g} dropped: it is the wall (${hit})`;
      const host = (d.design ?? d.type) as {notes?: string[]};
      host.notes = [...(host.notes ?? []), receipt];
      out.push(receipt);
    });
  }
  return out;
}
