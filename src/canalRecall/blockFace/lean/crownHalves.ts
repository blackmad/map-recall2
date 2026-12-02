/**
 * Lean faces, one gable on the party wall (David 2026-12-02 on mieris-32-50: plots 5-6 share one tall gable over their
 * party wall; we drew two spikes). The author draws each plot's half as a whole gable against the shared wall (plot 5
 * `crownAt {0.62, 1}`, plot 6 `{0, 0.38}`): two triangles side by side. Twice, with the glossary naming the kit's
 * `crownHalf`, the author kept the two spikes, so this is settled in code: two neighbouring gabled crowns of one kind that
 * both stand on their shared party wall are the two halves of one crown (`crownHalf` left/right, one rise, the mean of
 * the two). Own designs drawn on one plot change in place; a type plot takes a copy of its crown variant with the half
 * (`<variant>-half-left|right`). A mirrored type plot is left alone (a receipt). Pure: mutates `fd`, returns receipts.
 */
import type {FaceDesigns} from './designs.ts';

export const CROWN_HALVES = {
  /** A crown stands on the party wall when its span ends this close to it (share of the front). */
  edge: 0.03,
  gables: ['point', 'step', 'neck', 'raised-neck', 'bell'] as readonly string[],
  /**
   * Round A 8 (hasebroek-90-98, mieris-14-22, mieris-24-30): two whole gables side by side also stand on their party wall.
   * Where the strip's wall top over the party wall lies this far (m) under both crowns' apex reads, the photo shows a notch
   * between two gables: read, not drawn.
   */
  notchM: 0.5,
} as const;

/** The strip's wall top (m above the strip foot) over the party wall and over each crown's apex, for plots `i`, `i + 1`. */
export interface CrownTops { party: number; a: number; b: number }
export type CrownTopRead = (i: number, a: {from: number; to: number}, b: {from: number; to: number}) => CrownTops | null;

type Crown = Record<string, any>;

/** The crown a plot draws on its side towards `side` (own design: its first/last front; type: its crown variant). */
function crownOf(fd: FaceDesigns, i: number, side: 'left' | 'right'): {c: Crown; set: (half: 'left' | 'right', rise: number) => string | null} | null {
  const p = fd.plots[i], d = fd.designs.find(x => x.id === p.design);
  if (!d) return null;
  if (d.design) {
    const fronts = d.design.fronts as Crown[], f = side === 'left' ? fronts[0] : fronts[fronts.length - 1];
    // A traced outline (crownOutline, Round E 3) is the strip's own shape: no half crown over it.
    if (!f || f.crownOutline) return null;
    return {c: f, set: (half, rise) => {
      if (fd.plots.filter(q => q.design === d.id).length > 1) return `${p.pandId.slice(-6)}: its design is drawn on other plots`;
      f.crownHalf = half; f.crownRise = rise; f.crownAt = half === 'left' ? {...f.crownAt, to: 1} : {...f.crownAt, from: 0};
      return null;
    }};
  }
  const t = d.type, pl = (p.placement ?? {}) as Crown, name = pl.crown ?? Object.keys(t?.crowns ?? {})[0];
  const c = name ? (t?.crowns as Record<string, Crown> | undefined)?.[name] : undefined;
  if (!t || !c || c.crownOutline) return null;
  return {c, set: (half, rise) => {
    if (pl.mirror) return `${p.pandId.slice(-6)}: a mirrored type plot`;
    const crowns = t.crowns as Record<string, Crown>, nm = `${name}-half-${half}`;
    crowns[nm] = {...c, crownHalf: half, crownRise: rise, crownAt: half === 'left' ? {...c.crownAt, to: 1} : {...c.crownAt, from: 0}};
    p.placement = {...(p.placement ?? {}), crown: nm} as typeof p.placement;
    return null;
  }};
}

export interface CrownHalvesSettled { pands: [string, string]; receipt: string; drawn: boolean; /** The strip shows two gables: nothing to draw, no kit gap. */ two?: true }

export function settleCrownHalves(fd: FaceDesigns, tops?: CrownTopRead, r = CROWN_HALVES): CrownHalvesSettled[] {
  const out: CrownHalvesSettled[] = [];
  for (let i = 0; i + 1 < fd.plots.length; i++) {
    const a = crownOf(fd, i, 'right'), b = crownOf(fd, i + 1, 'left');
    if (!a || !b) continue;
    const ca = a.c, cb = b.c;
    if (!r.gables.includes(ca.gable) || ca.gable !== cb.gable || ca.crownHalf || cb.crownHalf || ca.crownGroups || cb.crownGroups) continue;
    if (!ca.crownAt || !cb.crownAt || ca.crownAt.to < 1 - r.edge || cb.crownAt.from > r.edge || ca.crownAt.from <= r.edge || cb.crownAt.to >= 1 - r.edge) continue;
    const rise = typeof ca.crownRise === 'number' && typeof cb.crownRise === 'number' ? Math.round((ca.crownRise + cb.crownRise) / 2 * 100) / 100 : ca.crownRise ?? cb.crownRise;
    const pands: [string, string] = [fd.plots[i].pandId, fd.plots[i + 1].pandId];
    const say = `lean crown halves (crownHalves.ts): ${pands.map(x => x.slice(-6)).join(' | ')} each drew a ${ca.gable} gable standing on their party wall (crownAt ${ca.crownAt.from}-${ca.crownAt.to} | ${cb.crownAt.from}-${cb.crownAt.to}): one gable over the wall`;
    // Both or neither: check both before writing.
    const why = [a, b].map((x, k) => fd.plots[i + k].placement && (fd.plots[i + k].placement as Crown).mirror && !fd.designs.find(d => d.id === fd.plots[i + k].design)?.design ? `${fd.plots[i + k].pandId.slice(-6)}: a mirrored type plot` : null).find(Boolean)
      ?? [i, i + 1].map(j => { const d = fd.designs.find(x => x.id === fd.plots[j].design); return d?.design && fd.plots.filter(q => q.design === d.id).length > 1 ? `${fd.plots[j].pandId.slice(-6)}: its design is drawn on other plots` : null; }).find(Boolean);
    if (why) { out.push({pands, drawn: false, receipt: `${say}; read, not drawn: ${why}`}); continue; }
    const t = tops?.(i, ca.crownAt, cb.crownAt);
    if (t && t.party < Math.min(t.a, t.b) - r.notchM) {
      out.push({pands, drawn: false, two: true, receipt: `${say}? no: the strip's wall top over the party wall (${t.party.toFixed(2)} m) lies under both apexes (${t.a.toFixed(2)} | ${t.b.toFixed(2)} m), two gables; kept`});
      i++; continue;
    }
    a.set('left', rise); b.set('right', rise);
    const receipt = `${say}; crownHalf left | right, rise ${rise}`;
    for (const j of [i, i + 1]) {
      const d = fd.designs.find(x => x.id === fd.plots[j].design)!, host = (d.design ?? d.type) as {notes?: string[]};
      host.notes = [...(host.notes ?? []).filter(n => !n.startsWith('lean crown halves') || !n.includes(fd.plots[j].pandId.slice(-6))), receipt];
    }
    out.push({pands, drawn: true, receipt});
    i++;
  }
  return out;
}
