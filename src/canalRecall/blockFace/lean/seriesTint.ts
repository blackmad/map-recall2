/**
 * Lean faces, one wall tint per series (Round A item 5, Fable critique 6: hasebroek-90-98 plots 1-3 drew #614335 /
 * #593b2e / #5a3c2f against plot 4's #a16f52 although plots 1-4 are one design; heije-41-53, reij-28-42). The per-plot
 * colour patch measures each plot's wall on its own, so the exposure of one panorama frame (sun, shade) is drawn as a
 * different brick on a plot of the same build.
 *
 * A series is the plots whose body says the same house: storeys, bays, window kind, head, surround and wall material
 * (the crown and the ground are variants, not another design). In a series of `minPlots`+, the plots whose brick falls in
 * the series' commonest wall family take the median brick (per channel) of those plots; a plot of another family or a
 * painted/stucco front keeps its own. Type plots move by `placement.paletteOverrides.brick`, own designs by their palette.
 * Pure: mutates `fd`, returns receipts.
 */
import type {FaceDesigns} from './designs.ts';
import {FAMILY_BOX, familyDistance, labOfHex, type WallFamily} from './frontRead.ts';

export const SERIES_TINT = {minPlots: 3, minMove: 8} as const;

const hexOk = (h: unknown): h is string => typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h);
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const dist = (a: string, b: string) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };

/** The nearest wall family of a hex (0 distance inside a box). */
export function familyOfHex(h: string): Exclude<WallFamily, 'painted'> {
  const lab = labOfHex(h);
  return (Object.keys(FAMILY_BOX) as Exclude<WallFamily, 'painted'>[]).reduce((a, b) => (familyDistance(lab, b) < familyDistance(lab, a) ? b : a));
}

export function settleSeriesTints(fd: FaceDesigns, r = SERIES_TINT): string[] {
  type Row = {i: number; sig: string; brick: string; set: (h: string) => void};
  const rows: Row[] = [];
  fd.plots.forEach((pl, i) => {
    const d = fd.designs.find(x => x.id === pl.design) as any;
    if (!d) return;
    const placement = (pl as any).placement ?? {};
    const body = d.design ? d.design.fronts?.[0] : d.type?.body;
    const pal = d.design ? d.design.palette : (d.type?.palettes?.[placement.palette] ?? Object.values(d.type?.palettes ?? {})[0]);
    if (!body || !pal) return;
    const mat = placement.paletteOverrides?.wallMaterial ?? pal.wallMaterial ?? 'brick';
    if (mat !== 'brick') return;
    const own = placement.paletteOverrides?.brick, brick = own ?? pal.brick;
    if (!hexOk(brick)) return;
    const sig = JSON.stringify([body.storeys, body.bays, body.windows, body.windowHead?.kind ?? null, body.windowSurround ?? null]);
    const set = d.design
      ? (h: string) => { if (fd.plots.every(q => q.design !== d.id || q === pl || rows.some(x => fd.plots[x.i] === q))) d.design.palette.brick = h; }
      : (h: string) => { (pl as any).placement = {...placement, paletteOverrides: {...(placement.paletteOverrides ?? {}), brick: h, ...(pal.wallTint ? {wallTint: pal.wallTint} : {})}}; };
    rows.push({i, sig, brick, set});
  });
  const out: string[] = [];
  for (const sig of new Set(rows.map(x => x.sig))) {
    const series = rows.filter(x => x.sig === sig);
    if (series.length < r.minPlots) continue;
    const fam = new Map<string, Row[]>();
    for (const x of series) { const f = familyOfHex(x.brick); fam.set(f, [...(fam.get(f) ?? []), x]); }
    const [family, members] = [...fam.entries()].sort((a, b) => b[1].length - a[1].length)[0];
    if (members.length < r.minPlots) continue;
    const med = hex([0, 1, 2].map(c => median(members.map(x => rgb(x.brick)[c]))));
    const moved = members.filter(x => dist(x.brick, med) >= r.minMove);
    if (!moved.length) continue;
    for (const x of moved) x.set(med);
    const kept = series.filter(x => !members.includes(x));
    out.push(`lean series tint (seriesTint.ts): plots ${series.map(x => x.i + 1).join(', ')} are one series; ${members.length} ${family} plots take the median brick ${med} (moved: ${moved.map(x => `${x.i + 1} ${x.brick}`).join(', ')})${kept.length ? `; other family kept: ${kept.map(x => `${x.i + 1} ${x.brick}`).join(', ')}` : ''}`);
  }
  return out;
}
