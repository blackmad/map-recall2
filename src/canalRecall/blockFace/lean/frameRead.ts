/**
 * Lean faces, the window frame colour from the strip (Round A item 1b, David 2026-12-02 on the Fable critique: "glass value
 * and frame colour/weight"). White frames are already handled: the strip's white frames are the face's white point and
 * every accent is carried through it (white.ts). What the author can still get wrong is the class: frames stated white
 * where the photo shows dark (black, brown, green) joinery, or stated dark where they read white.
 *
 * Read on the strip over the strip's own windows (windowSize.ts runs x storey sill..head): across each side of a window a
 * short horizontal profile runs from the pier wall into the glass. The frame is the extreme in between: lighter than both
 * the wall and the glass by `minStep` (a light frame), else darker than both by `darkStep` (a dark frame); neither, no reading (a frame the
 * colour of the wall or the glass is not "clearly read"). A design front whose read windows agree on one class (at least
 * `share` of `minWindows`+) and whose stated frame is the other class takes the measured colour: a light frame the kit
 * white (or its measured hex carried through the strip white when coloured), a dark or coloured one its measured hex.
 * A stated frame of the read class stays. Pure: mutates `fd`, returns receipts.
 */
import type {FaceDesigns} from './designs.ts';
import {balanceAccent, ACCENT_BALANCE} from './white.ts';
import {swatch} from '../../buildingRecipe/intent.ts';

export const FRAME_READ = {
  /** Luma step over (or under) both the wall and the glass that makes a frame read. */
  minStep: 14,
  /** A dark frame needs a deeper step (the reveal's shadow alone reads darker than wall and glass). */
  darkStep: 30,
  /** Read windows a design front needs, and the share of them agreeing on one class. */
  minWindows: 4, share: 0.6,
  /** A frame this light (luma) or lighter is a light frame as stated; this dark or darker a dark one. */
  lightLuma: 150, darkLuma: 95,
  /** HSV saturation over which a read frame is a colour (green, red, blue joinery), not white or black. */
  colourSat: 0.3,
} as const;

export type Rgb = [number, number, number];
export type FrameClass = 'light' | 'dark';
/** One window side's profile reading: the frame's extreme pixel and its class against the wall and the glass. */
export interface FrameSide { frame: Rgb; cls: FrameClass }
export interface FrameRead { design: string; front: number; windows: (FrameSide | null)[] }
export interface FrameSettled { design: string; front: number; cls: FrameClass; colour: string; receipt: string }

const luma = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const hex = (c: readonly number[]) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const unhex = (h: string): Rgb => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as Rgb;
const med = (v: Rgb[]): Rgb => { const m = (k: 0 | 1 | 2) => { const s = v.map(x => x[k]).sort((a, b) => a - b); return s[s.length >> 1]; }; return [m(0), m(1), m(2)]; };
const sat = (c: readonly number[]) => { const mx = Math.max(...c), mn = Math.min(...c); return mx ? (mx - mn) / mx : 0; };

/**
 * One side of a window: `profile` runs from the wall (index 0) into the glass; `wallN` samples at its start are the wall,
 * `glassN` at its end the glass, the rest the frame zone. Null when the frame is neither lighter nor darker than both.
 */
export function frameOnProfile(profile: Rgb[], wallN: number, glassN: number, r = FRAME_READ): FrameSide | null {
  if (profile.length < wallN + glassN + 2) return null;
  const wall = luma(med(profile.slice(0, wallN))), glass = luma(med(profile.slice(-glassN))), zone = profile.slice(wallN, profile.length - glassN);
  const hi = zone.reduce((a, b) => (luma(b) > luma(a) ? b : a)), lo = zone.reduce((a, b) => (luma(b) < luma(a) ? b : a));
  const up = luma(hi) - Math.max(wall, glass), down = Math.min(wall, glass) - luma(lo);
  // A light peak wins: a white frame always stands beside the reveal's shadow (cronj-1-17 d1 read "dark" on its shadow).
  if (up >= r.minStep) return {frame: hi, cls: 'light'};
  return down >= r.darkStep ? {frame: lo, cls: 'dark'} : null;
}

/** The stated frame's class (a swatch name resolved), or null for a mid tone the read cannot contradict. */
export function statedClass(frame: unknown, r = FRAME_READ): FrameClass | null {
  if (typeof frame !== 'string') return null;
  const h = swatch(frame);
  if (!/^#[0-9a-f]{6}$/i.test(h)) return null;
  const l = luma(unhex(h));
  return l >= r.lightLuma ? 'light' : l <= r.darkLuma ? 'dark' : null;
}

export function settleFrameColours(fd: FaceDesigns, reads: FrameRead[], r = FRAME_READ): FrameSettled[] {
  const out: FrameSettled[] = [];
  for (const rd of reads) {
    const d = fd.designs.find(x => x.id === rd.design);
    if (!d || rd.front !== 0) continue;
    const read = rd.windows.filter((w): w is FrameSide => !!w);
    if (read.length < r.minWindows) continue;
    const light = read.filter(w => w.cls === 'light'), dark = read.filter(w => w.cls === 'dark');
    const win = light.length >= dark.length ? light : dark;
    if (win.length < r.share * read.length) continue;
    const cls = win[0].cls, measured = med(win.map(w => w.frame));
    const pals = (d.design ? [d.design.palette] : Object.values(d.type?.palettes ?? {})) as unknown as Record<string, unknown>[];
    const wrong = pals.filter(p => { const s = statedClass(p.frame); return s !== null && s !== cls; });
    if (!wrong.length) continue;
    const coloured = sat(measured) >= r.colourSat;
    const wp = pals.map(p => p.whitePoint).find((w): w is string => typeof w === 'string');
    const colour = cls === 'light' && !coloured ? ACCENT_BALANCE.drawnWhite : wp ? balanceAccent(hex(measured), wp) : hex(measured);
    const tag = `${rd.design}${rd.front ? '#' + rd.front : ''}`;
    const receipt = `lean frame read (frameRead.ts): ${tag} frames read ${cls}${coloured ? ' (coloured)' : ''} ${hex(measured)} on ${win.length} of ${read.length} window sides, stated ${wrong.map(p => p.frame).join('/')}: frame ${colour}`;
    for (const p of wrong) p.frame = colour;
    const host = (d.design ?? d.type) as {notes?: string[]};
    host.notes = [...(host.notes ?? []).filter(n => !n.startsWith(`lean frame read (frameRead.ts): ${tag} `)), receipt];
    out.push({design: d.id, front: rd.front, cls, colour, receipt});
  }
  return out;
}
