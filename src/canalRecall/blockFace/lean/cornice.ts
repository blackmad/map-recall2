/**
 * Lean faces, a white cornice the front read names (koninginneweg-5-13 plot 1: the judge's "white cornice drawn as a
 * taupe band"; the front read's note "White stucco cornice at ~9.9 m"; the palette's cornice #8c806c was measured on the
 * strip under a tree's shade). A design whose plots' front-read notes name a white cornice or entablature on at least
 * half of them takes its palette's frame white (the measured painted white of the same front) as its cornice, when the
 * drawn cornice is more than `minDeltaL` darker. A receipt per design. Pure.
 */
import type {FaceDesigns} from './designs.ts';

export const WHITE_CORNICE = {
  note: /\bwhite\b[^.;]{0,30}\b(cornice|entablature)\b/i,
  /** The frame must read white (CIE L*) and the drawn cornice this much darker before it is replaced. */
  frameMinL: 80, minDeltaL: 15,
  share: 0.5,
} as const;

const lstar = (hex: string) => {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : y * 24389 / 27;
};
const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

export function whiteCornices(fd: FaceDesigns, readNotes: ReadonlyMap<string, string>, r = WHITE_CORNICE): {design: string; from: string; to: string; receipt: string}[] {
  const out: {design: string; from: string; to: string; receipt: string}[] = [];
  for (const d of fd.designs) {
    const plots = fd.plots.filter(p => p.design === d.id), said = plots.filter(p => r.note.test(readNotes.get(p.pandId) ?? ''));
    if (!plots.length || said.length < r.share * plots.length) continue;
    const pals = (d.design ? [d.design.palette] : Object.values(d.type?.palettes ?? {})) as unknown as Record<string, unknown>[];
    const changed: string[] = [];
    let from = '', to = '';
    for (const pal of pals) {
      const frame = pal.frame, cornice = pal.cornice;
      if (!isHex(frame) || !isHex(cornice) || lstar(frame) < r.frameMinL || lstar(frame) - lstar(cornice) < r.minDeltaL) continue;
      from = cornice; to = frame; pal.cornice = frame; changed.push(cornice);
    }
    for (const p of plots) {
      const ov = p.placement?.paletteOverrides as Record<string, unknown> | undefined;
      if (ov && isHex(ov.cornice) && isHex(ov.frame ?? to) && lstar(String(ov.frame ?? to)) >= r.frameMinL && lstar(String(ov.frame ?? to)) - lstar(ov.cornice) >= r.minDeltaL) { ov.cornice = ov.frame ?? to; changed.push(String(ov.cornice)); }
    }
    if (!changed.length) continue;
    const receipt = `lean white cornice (cornice.ts): the front read names a white cornice on ${said.map(p => p.pandId.slice(-6)).join(', ')} ("${readNotes.get(said[0].pandId)}"); cornice ${from} (L* ${lstar(from).toFixed(0)}) drawn in the front's measured white ${to}`;
    const notes = (d.design ? d.design.notes : d.type?.notes) ?? [];
    const next = [...notes.filter(n => !n.startsWith('lean white cornice')), receipt];
    if (d.design) d.design.notes = next; else if (d.type) d.type.notes = next;
    out.push({design: d.id, from, to, receipt});
  }
  return out;
}
