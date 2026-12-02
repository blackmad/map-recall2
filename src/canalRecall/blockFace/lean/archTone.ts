/**
 * Lean faces, the arch ring's colour (David 2026-12-02 on bast-18-30: "missing arched detailing over windows - I think
 * this is an issue in many places?"). The round-20 arch audit found the author drawing relieving arches with
 * `archRing.colour: "wall"` on 25 fronts of 9 faces: a ring in the wall's own brick, 3 cm proud, which cannot be seen at
 * sheet size or in the game, while the photos show the rings darker red (bast-18-30 plots 4-7) or in lighter voussoirs.
 *
 * Read on the strip over the strip's own windows (windowSize.ts `stripWindows`: window columns and per storey head), not
 * over the drawn ones, so a storey line drawn half a metre off does not move the sample: points along the arc a relieving
 * arch draws over each window (rise 0.25 x span, ring `ringM` thick, springing just over the head) against the pier wall
 * beside the window at mid height. When the ring differs from the wall by `minDelta` (RGB distance of the medians) on at
 * least `share` of the read windows, the design's wall-coloured ring takes the palette's `band` brick (set to the measured
 * ring when the palette states none, kept when it is near the ring), or the `stone` when the ring is light and near it;
 * otherwise the reading is a receipt, read but not drawn. Pure.
 */
import type {FaceDesigns} from './designs.ts';

export const ARCH_TONE = {
  /** RGB distance between the ring's and the wall's medians that makes a ring visible (the kit's wall ring is invisible). */
  minDelta: 22,
  /** Share of the read windows whose ring differs that the design needs (bast-18-30 160300: 3 of 6, medians 32 apart). */
  share: 0.5,
  /** Windows read before a design is settled. */
  minWindows: 3,
  /** A stated band or stone colour this near the measured ring is used as is. */
  nearDelta: 30,
  /** Ring geometry (fit.ts relieving arch): springs this far over the head, 0.06 m past each jamb, rise 0.25 x span. */
  springM: 0.04, ringM: 0.17, outM: 0.06, rise: 0.25,
  /** Wall sample: this far beside the window run, at mid height. */
  pierM: 0.3,
} as const;

export type Rgb = [number, number, number];
/** A pixel getter on the strip in span metres: x from the span's left, y up from the ground; null where void or off image. */
export type Sampler = (xM: number, yM: number) => Rgb | null;

const dist = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const med = (v: Rgb[]): Rgb | null => {
  if (!v.length) return null;
  const m = (k: 0 | 1 | 2) => { const s = v.map(x => x[k]).sort((a, b) => a - b); return s[s.length >> 1]; };
  return [m(0), m(1), m(2)];
};
const hex = (c: Rgb) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const unhex = (h: unknown): Rgb | null => typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as Rgb : null;
const luma = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** One window's ring and pier medians (null when too little of either is usable). */
export function ringOverWindow(at: Sampler, x0: number, x1: number, headM: number, sillM: number, r = ARCH_TONE): {ring: Rgb; wall: Rgb} | null {
  const span = x1 - x0 + 2 * r.outM, rise = r.rise * span, left = x0 - r.outM;
  // The arc through the springings and the crown; samples at mid thickness of the ring, inner 80 % of the arc.
  const R = (span * span / 4 + rise * rise) / (2 * rise), cx = left + span / 2, cy = headM + r.springM + rise - R;
  const ring: Rgb[] = [];
  const half = Math.asin(Math.min(1, span / 2 / R));
  for (let k = 0; k <= 12; k++) {
    const t = -half * 0.8 + (1.6 * half) * k / 12;
    for (const dr of [0.3, 0.5, 0.7]) {
      const rr = R + r.ringM * dr, p = at(cx + rr * Math.sin(t), cy + rr * Math.cos(t));
      if (p) ring.push(p);
    }
  }
  const wall: Rgb[] = [], mid = (headM + sillM) / 2;
  for (const x of [x0 - r.pierM, x1 + r.pierM]) for (let dy = -0.3; dy <= 0.3; dy += 0.1) { const p = at(x, mid + dy); if (p) wall.push(p); }
  const rm = med(ring), wm = med(wall);
  return rm && wm && ring.length >= 12 && wall.length >= 4 ? {ring: rm, wall: wm} : null;
}

export interface ArchToneRead { design: string; front: number; windows: {ring: Rgb; wall: Rgb; storey?: number; pandId?: string}[] }
export interface ArchToneSettled { design: string; front: number; mode: 'band' | 'stone' | 'read-not-drawn' | 'same'; ring: string; wall: string; receipt: string }

/**
 * Settle the wall-coloured rings of each design front from its read windows (mutates `fd`): only fronts whose
 * `windowHead.archRing.colour` is `wall` change; a front without a ring is left to the author (the audit reports it).
 */
export function settleArchTones(fd: FaceDesigns, reads: ArchToneRead[], r = ARCH_TONE): ArchToneSettled[] {
  const out: ArchToneSettled[] = [];
  for (const rd of reads) {
    const d = fd.designs.find(x => x.id === rd.design);
    const fr = (d?.design ? d.design.fronts[rd.front] : rd.front === 0 ? d?.type?.body : undefined) as Record<string, any> | undefined;
    const ringSpec = fr?.windowHead?.archRing;
    if (!d || !fr || !ringSpec || ringSpec.colour !== 'wall' || rd.windows.length < r.minWindows) continue;
    const differ = rd.windows.filter(w => dist(w.ring, w.wall) >= r.minDelta);
    const ring = med(rd.windows.map(w => w.ring))!, wall = med(rd.windows.map(w => w.wall))!;
    const say = `lean arch tone (archTone.ts): ring ${hex(ring)} vs wall ${hex(wall)} over ${rd.windows.length} window(s) on the strip, ${differ.length} differ by ${r.minDelta}+`;
    if (differ.length < r.share * rd.windows.length) { out.push({design: d.id, front: rd.front, mode: 'same', ring: hex(ring), wall: hex(wall), receipt: `${say}; the ring reads as the wall, kept`}); continue; }
    const pals = (d.design ? [d.design.palette] : Object.values(d.type?.palettes ?? {})) as unknown as Record<string, unknown>[];
    const light = luma(ring) > luma(wall) + 25;
    const stone = pals.map(p => unhex(p.stone)).find(c => c && dist(c, ring) <= r.nearDelta);
    let mode: ArchToneSettled['mode'] = 'read-not-drawn', why = '';
    if (light && stone) { mode = 'stone'; why = 'light voussoirs near the palette stone'; }
    else {
      const bands = pals.map(p => unhex(p.band));
      if (bands.every(b => b === null)) { for (const p of pals) p.band = hex(ring); mode = 'band'; why = `palette band set to the measured ring ${hex(ring)}`; }
      else if (bands.every(b => b && dist(b, ring) <= r.nearDelta)) { mode = 'band'; why = 'the stated band brick is the ring'; }
      else why = `the stated band ${pals.map(p => p.band).join('/')} is not the ring and colours the bands too`;
    }
    if (mode !== 'read-not-drawn') fr.windowHead = {...fr.windowHead, archRing: {...ringSpec, colour: mode}};
    const receipt = `${say}; ${mode === 'read-not-drawn' ? `read, not drawn: ${why}` : `ring drawn in ${mode} (${why})`}`;
    if (d.design) d.design.notes = [...(d.design.notes ?? []).filter(n => !n.startsWith('lean arch tone')), receipt];
    else if (d.type) d.type.notes = [...(d.type.notes ?? []).filter(n => !n.startsWith('lean arch tone')), receipt];
    out.push({design: d.id, front: rd.front, mode, ring: hex(ring), wall: hex(wall), receipt});
  }
  return out;
}

