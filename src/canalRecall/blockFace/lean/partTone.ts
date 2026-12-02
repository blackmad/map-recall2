/**
 * Lean faces, part-tone settle (Fable consult 2026-12-02: "the rows miss the photo's tonal pattern, not its geometry").
 * mieris-24-30's window arches are flush salmon voussoirs at ~1.5x the wall's luma, drawn as dark hoods at ~0.7x; its
 * balcony consoles and floors are dark iron, drawn as white slabs; hasebroek-105-115 has no cornice in the photo but a
 * cream line in the render.
 *
 * Read per plot and part class (lean/partMask.ts) in the strip's frame: the strip's robust median over the class's pixels
 * (eroded, blown and leafy pixels left out) as a luma ratio to the plot's wall, with its hue; the model render's median
 * over the same pixels the same way. A part abstains when too few pixels read, or too many are blown or leaf.
 *
 * Settle (pure, mutates `fd`): a part whose drawn tone stands off the photo's (opposite polarity, or more than `fixLog`
 * apart in log luma ratio) takes the photo's tone where it has its own colour slot: the arch ring (`archRing.tone`), the
 * balcony platform (`balconies.colour`), the dormer body (`dormerColour`), the cornice paint (`palette.cornice`; a cornice
 * the strip reads as the wall is merged into the wall colour), a dark tympanum the strip reads as the wall or lighter is
 * dropped. The colour is the photo's part carried through the strip's white balance (white.ts balanceAccent); a second
 * pass (`correctPartTones`) scales a slot already set by the drawn/photo ratio still left. A face without such a part
 * is untouched (byte-identical).
 *
 * Polarity: a part drawn lighter than the wall where the photo shows it darker, or the reverse (each by `margin`), is a
 * polarity disagreement; `polarityHolds` lists those left after the settle (the face holds with the receipts).
 */
import type {FaceDesigns} from './designs.ts';
import {PART_CLASSES, idOfByte, type PartClass} from './partMask.ts';
import {balanceAccent, lumaOf} from './white.ts';

export type Rgb = [number, number, number];
export interface ToneRaster { rgb: Uint8Array | Uint8ClampedArray | Buffer; width: number; height: number }

export const PART_TONE = {
  /** Mask erosion (px): a pixel reads only when its neighbours this far off on all four sides carry the same class. */
  erode: 1,
  /** Fewest readable pixels a part (or the plot's wall) needs. */
  minPixels: 40,
  /** Blown pixels (sky, glare; isSky) and the share of them that makes a part abstain (glass excepted: its glare is its tone). */
  blownLuma: 238, blownShare: 0.45,
  /** Sky-adjacent parts (dormer, coping, roof, cornice): a white dormer or cornice against the sky blows out, and what is
   *  left reads near the wall; abstain at a lower blown share instead of drawing it grey. */
  skyBlownShare: 0.2,
  /** Leaf pixels (green hue, some saturation) and the share that makes a part abstain. */
  leafShare: 0.35,
  /** Polarity: lighter at ratio >= 1 + margin, darker at <= 1 / (1 + margin). */
  margin: 0.2,
  /** A part reads as the wall within this luma ratio (a cornice the strip cannot tell from the wall). */
  sameTol: 0.1,
  /** A drawn part this far from the photo's (|ln drawn/photo|) is settled. */
  fixLog: 0.25,
  /** Ring and dormer: a saturation (over the wall's) this far from the photo's (|ln|) is settled too. */
  satLog: 0.35,
  /** Correction pass: the most a slot is scaled at once. */
  maxGain: 2.2,
} as const;

const med = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
const hex = (c: readonly number[]) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const unhex = (h: unknown): Rgb | null => typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as Rgb : null;
export function hueOf([r, g, b]: readonly number[]): number {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx === mn) return 0;
  return mx === r ? (60 * ((g - b) / (mx - mn)) + 360) % 360 : mx === g ? 60 * ((b - r) / (mx - mn)) + 120 : 60 * ((r - g) / (mx - mn)) + 240;
}
/** A leaf pixel: green-dominant hue with some saturation (trees in front of the facade). */
export const isLeaf = ([r, g, b]: readonly number[]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx > 0 && (mx - mn) / mx > 0.15 && g >= r && g >= b && hueOf([r, g, b]) > 65 && hueOf([r, g, b]) < 170; };

/** A sky pixel: bright and blue-leaning, or bright and neutral over the eaves (pale zinc reads as sky too: Round E-1). */
const SKY_ADJACENT = new Set<string>(['dormer', 'coping', 'roof', 'cornice']);
export const isSky = ([r, g, b]: readonly number[]) => lumaOf([r, g, b]) > 165 && b >= r + 6 && b >= g;

export interface ToneSide { rgb: Rgb; luma: number; ratio: number; hue: number; /** the plot's wall median it is read against */ wall: Rgb; /** HSV saturation over the wall's */ satRatio: number }
export interface PartToneRead {
  plot: number; pandId: string; cls: PartClass; pixels: number;
  photo?: ToneSide; drawn?: ToneSide;
  /** Why the part was not read (too few pixels, blown, leaf, no wall). */
  abstain?: string;
}

/**
 * Per plot and part class: the strip's and the render's medians over the class's (eroded) mask pixels as luma ratios to
 * the plot's wall. `mask` holds one id per pixel (partMask.ts idOfByte of the mask PNG's red byte).
 */
export function measurePartTones(a: {strip: ToneRaster; render: ToneRaster; mask: Uint8Array; plots: {pandId: string; px: [number, number]}[]}, r = PART_TONE): PartToneRead[] {
  const {strip, render, mask} = a, W = strip.width, H = strip.height, e = r.erode, out: PartToneRead[] = [];
  if (render.width !== W || render.height !== H || mask.length !== W * H) throw Error('part tone: strip, render and mask differ in size');
  const px = (img: ToneRaster, i: number): Rgb => [img.rgb[i * 3], img.rgb[i * 3 + 1], img.rgb[i * 3 + 2]];
  a.plots.forEach((pl, k) => {
    const x0 = Math.max(e, pl.px[0] + e), x1 = Math.min(W - e, pl.px[1] - e);
    const by = new Map<number, number[]>();
    for (let y = e; y < H - e; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x, id = mask[i];
      if (!id || mask[i - e] !== id || mask[i + e] !== id || mask[i - e * W] !== id || mask[i + e * W] !== id) continue;
      let l = by.get(id); if (!l) by.set(id, l = []); l.push(i);
    }
    const side = (img: ToneRaster, idx: number[]) => { const c = [0, 1, 2].map(ch => med(idx.map(i => img.rgb[i * 3 + ch]))) as Rgb; return {rgb: c, luma: lumaOf(c)}; };
    const usable = (cls: PartClass, idx: number[]) => {
      let blown = 0, leaf = 0;
      const keep = idx.filter(i => { const c = px(strip, i); if (isLeaf(c)) { leaf++; return false; } if (cls !== 'glass' && (lumaOf(c) >= r.blownLuma || isSky(c))) { blown++; return false; } return true; });
      const why = idx.length < r.minPixels ? `${idx.length} px` : leaf > r.leafShare * idx.length ? `leaf ${Math.round(100 * leaf / idx.length)} %` : blown > (SKY_ADJACENT.has(cls) ? r.skyBlownShare : r.blownShare) * idx.length ? `blown ${Math.round(100 * blown / idx.length)} %` : keep.length < r.minPixels ? `${keep.length} px readable` : null;
      return {keep, why};
    };
    const wallIdx = usable('wall', by.get(1) ?? []);
    const wp = wallIdx.why ? null : side(strip, wallIdx.keep), wd = wallIdx.why ? null : side(render, wallIdx.keep);
    PART_CLASSES.forEach((cls, j) => {
      const idx = by.get(j + 1) ?? [];
      if (!idx.length) return;
      const base = {plot: k + 1, pandId: pl.pandId, cls, pixels: idx.length};
      if (!wp || !wd) { out.push({...base, abstain: `wall: ${wallIdx.why}`}); return; }
      const u = cls === 'wall' ? wallIdx : usable(cls, idx);
      if (u.why) { out.push({...base, abstain: u.why}); return; }
      const p = side(strip, u.keep), d = side(render, u.keep), sat = (c: readonly number[]) => { const mx = Math.max(...c); return mx ? (mx - Math.min(...c)) / mx : 0; };
      const satRatio = (c: Rgb, w: Rgb) => +(sat(c) / Math.max(0.03, sat(w))).toFixed(3);
      out.push({...base, pixels: u.keep.length,
        photo: {rgb: p.rgb, luma: +p.luma.toFixed(1), ratio: +(p.luma / Math.max(1, wp.luma)).toFixed(3), hue: Math.round(hueOf(p.rgb)), wall: wp.rgb, satRatio: satRatio(p.rgb, wp.rgb)},
        drawn: {rgb: d.rgb, luma: +d.luma.toFixed(1), ratio: +(d.luma / Math.max(1, wd.luma)).toFixed(3), hue: Math.round(hueOf(d.rgb)), wall: wd.rgb, satRatio: satRatio(d.rgb, wd.rgb)}});
    });
  });
  return out;
}

/** The mask ids of a decoded mask PNG (3 or 4 channels). */
export function maskIds(data: Uint8Array | Buffer, channels: number): Uint8Array {
  const n = data.length / channels, out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = idOfByte(data[i * channels]);
  return out;
}

export const polarity = (ratio: number, r = PART_TONE) => (ratio >= 1 + r.margin ? 1 : ratio <= 1 / (1 + r.margin) ? -1 : 0);
/** Opposite polarities: drawn lighter than the wall where the photo is darker, or the reverse. */
export const disagrees = (x: PartToneRead, r = PART_TONE) => !!x.photo && !!x.drawn && x.cls !== 'wall' && polarity(x.photo.ratio, r) * polarity(x.drawn.ratio, r) === -1;
export const polarityScore = (reads: PartToneRead[], r = PART_TONE) => reads.filter(x => disagrees(x, r)).length;

/** The settled classes (a colour slot of their own). */
export const SETTLED_CLASSES: readonly PartClass[] = ['arch', 'tympanum', 'balcony', 'dormer', 'cornice'];

export interface PartToneSettled { design: string; cls: PartClass; field: string; from?: unknown; to?: unknown; receipt: string }

type Obj = Record<string, any>;
/** The objects a plot's design draws its front from: the front (own design or type body), its crown variant, its palettes. */
function hostsOf(fd: FaceDesigns, design: string) {
  const d = fd.designs.find(x => x.id === design) as Obj | undefined;
  if (!d) return null;
  const front: Obj | undefined = d.design ? d.design.fronts?.[0] : d.type?.body;
  const palettes: Obj[] = d.design ? [d.design.palette] : Object.values(d.type?.palettes ?? {});
  return {d, front, palettes, host: (d.design ?? d.type) as Obj};
}

const merged = (reads: PartToneRead[]) => {
  const ok = reads.filter(x => x.photo && x.drawn);
  if (!ok.length) return null;
  const pr = med(ok.map(x => x.photo!.ratio)), dr = med(ok.map(x => x.drawn!.ratio));
  const rgb = [0, 1, 2].map(c => med(ok.map(x => x.photo!.rgb[c]))) as Rgb;
  const ps = med(ok.map(x => x.photo!.satRatio)), ds = med(ok.map(x => x.drawn!.satRatio));
  return {photoRatio: pr, drawnRatio: dr, photoRgb: rgb, plots: ok.map(x => x.plot), off: Math.abs(Math.log(dr / pr)), opposite: polarity(pr) * polarity(dr) === -1,
    photoSat: ps, drawnSat: ds, satOff: Math.abs(Math.log(Math.max(0.05, ds) / Math.max(0.05, ps)))};
};

/**
 * First pass: the photo's tone into each settled class's slot, per design (the median over its plots' reads). Mutates
 * `fd`; returns receipts. Only parts whose drawn tone stands off the photo's (opposite polarity or `fixLog`) move.
 */
export function settlePartTones(fd: FaceDesigns, reads: PartToneRead[], r = PART_TONE): PartToneSettled[] {
  const out: PartToneSettled[] = [];
  for (const design of new Set(fd.plots.map(p => p.design))) {
    const h = hostsOf(fd, design);
    if (!h || !h.front) continue;
    const plotNos = fd.plots.map((p, i) => (p.design === design ? i + 1 : 0)).filter(Boolean);
    const whitePoint = h.palettes.map(p => p.whitePoint).find(w => unhex(w)) as string | undefined;
    const brick = h.palettes.map(p => p.brick).find(b => unhex(b)) as string | undefined;
    const say = (cls: PartClass, m: NonNullable<ReturnType<typeof merged>>) => `lean part tone (partTone.ts): ${design} ${cls} on plots ${m.plots.join(', ')} reads ${m.photoRatio.toFixed(2)}x the wall on the strip, drawn ${m.drawnRatio.toFixed(2)}x (saturation ${m.photoSat.toFixed(2)}x | ${m.drawnSat.toFixed(2)}x the wall's)`;
    const note = (receipt: string) => { h.host.notes = [...(h.host.notes ?? []).filter((n: string) => !n.startsWith(`lean part tone (partTone.ts): ${design} ${receipt.split(' ')[5]} `)), receipt]; };
    // The photo's part through the strip's white balance (white.ts); without a white point, as photographed (the
    // correction pass takes it the rest of the way).
    const tone = (m: NonNullable<ReturnType<typeof merged>>) => whitePoint ? balanceAccent(hex(m.photoRgb), whitePoint) : hex(m.photoRgb);
    for (const cls of SETTLED_CLASSES) {
      const m = merged(reads.filter(x => x.cls === cls && plotNos.includes(x.plot)));
      // Ring and dormer also move on colour: mieris-14-22's pale voussoirs drawn saturated orange at the same luma.
      const pale = !!m && (cls === 'arch' || cls === 'dormer') && m.satOff >= r.satLog;
      if (!m || (!m.opposite && m.off < r.fixLog && !pale)) continue;
      // A cornice moves only on a polarity error or where the strip cannot tell it from the wall: its drawn band is often
      // deeper than the photo's moulding, so a lighter-but-less-light read is geometry, not paint.
      if (cls === 'cornice' && !m.opposite && !(Math.abs(m.photoRatio - 1) <= r.sameTol && polarity(m.drawnRatio) !== 0)) continue;
      const f = h.front, base = say(cls, m);
      if (cls === 'arch') {
        const ring = f.windowHead?.archRing;
        if (!ring || f.windowHead.kind === 'flat') continue;
        const to = tone(m); f.windowHead = {...f.windowHead, archRing: {...ring, tone: to}};
        const receipt = `${base}: the ring takes its own tone ${to}`; note(receipt); out.push({design, cls, field: 'windowHead.archRing.tone', from: ring.tone, to, receipt});
      } else if (cls === 'tympanum') {
        const t = f.windowHead?.tympanum;
        if ((t !== 'dark' && t !== 'band') || (polarity(m.photoRatio) < 0 && !m.opposite)) continue;
        const {tympanum: _t, ...rest} = f.windowHead; f.windowHead = rest;
        const receipt = `${base}: the ${t} tympanum is dropped (the strip shows the field as the wall or lighter)`; note(receipt); out.push({design, cls, field: 'windowHead.tympanum', from: t, to: undefined, receipt});
      } else if (cls === 'balcony') {
        const b = f.balconies;
        if (!b || !['timber-bracketed', 'stone-console', 'iron-bracketed'].includes(b.style)) continue;
        const to = tone(m); f.balconies = {...b, colour: to};
        const receipt = `${base}: platform and consoles take ${to}`; note(receipt); out.push({design, cls, field: 'balconies.colour', from: b.colour, to, receipt});
      } else if (cls === 'dormer') {
        const targets: Obj[] = [];
        if (f.dormers) targets.push(f);
        for (const c of Object.values((h.d.type?.crowns ?? {}) as Record<string, Obj>)) if (c?.dormers) targets.push(c);
        if (!targets.length) continue;
        const to = tone(m); for (const t of targets) t.dormerColour = to;
        const receipt = `${base}: the dormer body takes ${to}`; note(receipt); out.push({design, cls, field: 'dormerColour', to, receipt});
      } else if (cls === 'cornice') {
        if (f.cornice === 'none' || !h.palettes.some(p => typeof p.cornice === 'string')) continue;
        const same = Math.abs(m.photoRatio - 1) <= r.sameTol;
        if (same && !brick) continue;
        const to = same ? brick! : tone(m), from = h.palettes.map(p => p.cornice);
        for (const p of h.palettes) p.cornice = to;
        const receipt = `${base}: ${same ? `the strip cannot tell the cornice from the wall: merged, drawn in the wall brick ${to}` : `the cornice paint takes ${to}`}`; note(receipt); out.push({design, cls, field: 'palette.cornice', from, to, receipt});
      }
    }
  }
  return out;
}

/**
 * Correction pass on a render of the first pass: a slot this round set (`archRing.tone`, `balconies.colour`,
 * `dormerColour`, a non-merged `palette.cornice`) still `fixLog` off the photo is scaled by photo/drawn luma (capped).
 */
export function correctPartTones(fd: FaceDesigns, reads: PartToneRead[], set: PartToneSettled[], r = PART_TONE): PartToneSettled[] {
  const out: PartToneSettled[] = [];
  for (const s of set) {
    if (s.field === 'windowHead.tympanum' || (s.field === 'palette.cornice' && /merged/.test(s.receipt))) continue;
    const h = hostsOf(fd, s.design);
    const plotNos = fd.plots.map((p, i) => (p.design === s.design ? i + 1 : 0)).filter(Boolean);
    const m = merged(reads.filter(x => x.cls === s.cls && plotNos.includes(x.plot)));
    if (!h || !h.front || !m || m.off < r.fixLog * 0.6) continue;
    // Per channel (light/dark and hue), each gain capped, then the whole held under 255 so the hue survives.
    // Luma only: the first pass's hue (the photo's, white-balanced) is kept. Per-channel gains were tried on mieris-24-30
    // and tinted a ring lavender: a ring read a little off its place takes in glass and sky.
    const k = m.photoRatio / m.drawnRatio, g = [k, k, k].map(v => Math.max(1 / r.maxGain, Math.min(r.maxGain, v)));
    const scale = (c: string) => { const v = unhex(c)!.map((x, i) => Math.max(8, x) * g[i]), over = Math.max(...v) / 255; return hex(over > 1 ? v.map(x => x / over) : v); };
    const f = h.front;
    let to: string | undefined;
    if (s.field === 'windowHead.archRing.tone' && f.windowHead?.archRing?.tone) f.windowHead.archRing.tone = to = scale(f.windowHead.archRing.tone);
    else if (s.field === 'balconies.colour' && f.balconies?.colour) f.balconies.colour = to = scale(f.balconies.colour);
    else if (s.field === 'dormerColour') { for (const t of [f, ...Object.values((h.d.type?.crowns ?? {}) as Record<string, Obj>)]) if (t?.dormerColour) t.dormerColour = to = scale(t.dormerColour); }
    else if (s.field === 'palette.cornice') for (const p of h.palettes) if (unhex(p.cornice)) p.cornice = to = scale(p.cornice);
    if (!to) continue;
    const receipt = `lean part tone (partTone.ts): ${s.design} ${s.cls} correction: drawn ${m.drawnRatio.toFixed(2)}x against the strip's ${m.photoRatio.toFixed(2)}x, scaled x${g[0].toFixed(2)} to ${to}`;
    h.host.notes = [...(h.host.notes ?? []), receipt];
    out.push({design: s.design, cls: s.cls, field: s.field, to, receipt});
  }
  return out;
}

/** The polarity disagreements left: one receipt per part (the face holds when any is left). */
export function polarityHolds(reads: PartToneRead[], r = PART_TONE): string[] {
  return reads.filter(x => disagrees(x, r)).map(x => `part tone hold: plot ${x.plot} (${x.pandId.slice(-6)}) ${x.cls} drawn ${x.drawn!.ratio.toFixed(2)}x the wall, the strip shows ${x.photo!.ratio.toFixed(2)}x (${polarity(x.photo!.ratio, r) > 0 ? 'lighter' : 'darker'}); no slot settles it`);
}
