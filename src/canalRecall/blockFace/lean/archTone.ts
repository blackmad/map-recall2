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
 * otherwise the reading is a receipt, read but not drawn.
 * Round A (2026-12-02): the ring is the shallow one fit.ts now draws (rise 0.12, 3 cm past the jambs); a `band` ring with
 * no stated band (drawn in the shadowed wall) is read like a wall ring; a dark tympanum over a field that reads as the wall
 * is dropped. Pure.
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
  /** Ring geometry (fit.ts relieving arch, Round A RELIEVING_ARCH): springs this far over the head, 0.03 m past each jamb, rise 0.12 x span. */
  springM: 0.04, ringM: 0.17, outM: 0.03, rise: 0.12,
  /** Wall sample: this far beside the window run, at mid height. */
  pierM: 0.3,
  /** Springing offsets searched over the read head (m), and the luma of blown (sky, glare) pixels left out. */
  search: [-0.1, -0.05, 0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3] as readonly number[], blown: 225,
  /** A searched arc is a brick or stone ring only within this share of the wall's luma (glass and reveal shadow are not). */
  lumaBand: [0.6, 1.35] as const,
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
export function ringOverWindow(at: Sampler, x0: number, x1: number, headM: number, sillM: number, r = ARCH_TONE): {ring: Rgb; wall: Rgb; tymp?: Rgb} | null {
  const span = x1 - x0 + 2 * r.outM, rise = r.rise * span, left = x0 - r.outM;
  // The arc through the springings and the crown; samples at mid thickness of the ring, inner 80 % of the arc.
  const R = (span * span / 4 + rise * rise) / (2 * rise), cx = left + span / 2;
  const half = Math.asin(Math.min(1, span / 2 / R));
  const wall: Rgb[] = [], mid = (headM + sillM) / 2;
  for (const x of [x0 - r.pierM, x1 + r.pierM]) for (let dy = -0.3; dy <= 0.3; dy += 0.1) { const p = at(x, mid + dy); if (p) wall.push(p); }
  // Round A: the strip's head line is read off the glass and can sit 0.1-0.3 m off the ring (mieris-24-30 read its blown
  // glass as a white ring). The ring is taken at the springing offset (r.search) whose arc reads farthest from the wall,
  // blown pixels (luma >= r.blown) dropped and arcs outside r.lumaBand of the wall (shadow, glass) passed over.
  const wm0 = med(wall), arcAt = (dy: number) => {
    const cy = headM + r.springM + dy + rise - R, out: Rgb[] = [];
    for (let k = 0; k <= 12; k++) {
      const t = -half * 0.8 + (1.6 * half) * k / 12;
      for (const dr of [0.3, 0.5, 0.7]) { const rr = R + r.ringM * dr, p = at(cx + rr * Math.sin(t), cy + rr * Math.cos(t)); if (p && luma(p) < r.blown) out.push(p); }
    }
    return out;
  };
  let ring: Rgb[] = arcAt(0), best = -1, at0 = 0;
  if (wm0) for (const dy of r.search) { const a = arcAt(dy), m = med(a); if (m && a.length >= 12 && luma(m) >= r.lumaBand[0] * luma(wm0) && luma(m) <= r.lumaBand[1] * luma(wm0) && dist(m, wm0) > best) { best = dist(m, wm0); ring = a; at0 = dy; } }
  // The tympanum: the field between the head and the arc's crown, middle half of the span.
  const tymp: Rgb[] = [];
  for (let x = left + span * 0.25; x <= left + span * 0.75; x += 0.05) for (let y = headM + at0 + r.springM + 0.02; y < headM + at0 + r.springM + rise * 0.8; y += 0.03) { const p = at(x, y); if (p && luma(p) < r.blown) tymp.push(p); }
  const rm = med(ring), wm = med(wall), tm = tymp.length >= 6 ? med(tymp) : null;
  return rm && wm && ring.length >= 12 && wall.length >= 4 ? {ring: rm, wall: wm, ...(tm ? {tymp: tm} : {})} : null;
}

export interface ArchToneRead { design: string; front: number; windows: {ring: Rgb; wall: Rgb; tymp?: Rgb; storey?: number; pandId?: string}[] }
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
    if (!d || !fr || !ringSpec || (ringSpec.colour !== 'wall' && ringSpec.colour !== 'band') || rd.windows.length < r.minWindows) continue;
    const pals0 = (d.design ? [d.design.palette] : Object.values(d.type?.palettes ?? {})) as unknown as Record<string, unknown>[];
    // Round A: a band ring with no stated band draws in the shadowed wall (the dark-tympanum accent, the "dark stepped hats"
    // of mieris-24-30); it is read like a wall ring. A stated band is the author's measured brick and stays.
    if (ringSpec.colour === 'band' && pals0.some(p => unhex(p.band))) continue;
    // Round A: a dark or band tympanum over a field the strip reads as the wall is dropped (the photo shows brick under the ring).
    const tymps = rd.windows.filter(w => w.tymp);
    let tympNote = '';
    if ((fr.windowHead?.tympanum === 'dark' || fr.windowHead?.tympanum === 'band') && tymps.length >= r.minWindows && tymps.filter(w => dist(w.tymp!, w.wall) < r.minDelta).length >= r.share * tymps.length) {
      const {tympanum: _t, ...rest} = fr.windowHead; fr.windowHead = rest;
      tympNote = `; tympanum read as the wall on ${tymps.length} window(s), dropped`;
    }
    const differ = rd.windows.filter(w => dist(w.ring, w.wall) >= r.minDelta);
    const ring = med(rd.windows.map(w => w.ring))!, wall = med(rd.windows.map(w => w.wall))!;
    const say = `lean arch tone (archTone.ts): ring ${hex(ring)} vs wall ${hex(wall)} over ${rd.windows.length} window(s) on the strip, ${differ.length} differ by ${r.minDelta}+`;
    if (differ.length < r.share * rd.windows.length) {
      const receipt = `${say}; the ring reads as the wall, kept${tympNote}`;
      if (tympNote) { const host = (d.design ?? d.type) as {notes?: string[]}; host.notes = [...(host.notes ?? []).filter(n => !n.startsWith('lean arch tone')), receipt]; }
      out.push({design: d.id, front: rd.front, mode: 'same', ring: hex(ring), wall: hex(wall), receipt}); continue;
    }
    const pals = (d.design ? [d.design.palette] : Object.values(d.type?.palettes ?? {})) as unknown as Record<string, unknown>[];
    const light = luma(ring) > luma(wall) + 25;
    const stone = pals.map(p => unhex(p.stone)).find(c => c && dist(c, ring) <= r.nearDelta);
    let mode: ArchToneSettled['mode'] = 'read-not-drawn', why = '';
    if (light && stone) { mode = 'stone'; why = 'light voussoirs near the palette stone'; }
    else {
      const bands = pals.map(p => unhex(p.band));
      // A band brick would also turn the front's stone lintel/speklagen courses into brick stripes (fit.ts bandBrick).
      if (bands.every(b => b === null) && ['lintel', 'both', 'speklagen'].includes(fr.bands)) why = `a band brick would recolour the ${fr.bands} courses`;
      else if (bands.every(b => b === null)) { for (const p of pals) p.band = hex(ring); mode = 'band'; why = `palette band set to the measured ring ${hex(ring)}`; }
      else if (bands.every(b => b && dist(b, ring) <= r.nearDelta)) { mode = 'band'; why = 'the stated band brick is the ring'; }
      else why = `the stated band ${pals.map(p => p.band).join('/')} is not the ring and colours the bands too`;
    }
    if (mode !== 'read-not-drawn') fr.windowHead = {...fr.windowHead, archRing: {...ringSpec, colour: mode}};
    const receipt = `${say}; ${mode === 'read-not-drawn' ? `read, not drawn: ${why}` : `ring drawn in ${mode} (${why})`}${tympNote}`;
    if (d.design) d.design.notes = [...(d.design.notes ?? []).filter(n => !n.startsWith('lean arch tone')), receipt];
    else if (d.type) d.type.notes = [...(d.type.notes ?? []).filter(n => !n.startsWith('lean arch tone')), receipt];
    out.push({design: d.id, front: rd.front, mode, ring: hex(ring), wall: hex(wall), receipt});
  }
  return out;
}

