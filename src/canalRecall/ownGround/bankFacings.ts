// Paved ground the survey marks as lying on a slope (BGT `op_talud`): the stone banks beside the overpasses' abutments. Staged by
// scripts/own-ground/fetch-bgt-slopes.ts; drawn as facing by levels/slopePaving.ts faceBanks.
import FILE from './bankFacings.json' with { type: 'json' };

import type { BankFacing } from './levels/slopePaving.js';

type Ring = [number, number][];
/** `s`: a planted verge (stage-steep-berms.ts), with the strip along its line. */
const GREEN_PAD_M = 2.5;
let placed: BankFacing[] | null = null;
const place = (toLocal: (lng: number, lat: number) => readonly number[]): BankFacing[] => (placed ??= (FILE as unknown as { g: Ring[]; t?: string; s?: 1 }[]).map(f => {
  const rings = f.g.map(r => r.map(p => { const q = toLocal(p[0], p[1]); return [q[0], q[1]] as [number, number]; })), xs = rings[0].map(p => p[0]), ys = rings[0].map(p => p[1]);
  return { rings, ...(f.t ? { tone: f.t } : {}), ...(f.s ? { pad: GREEN_PAD_M } : {}), box: [Math.min(...xs) - (f.s ? GREEN_PAD_M : 0), Math.min(...ys) - (f.s ? GREEN_PAD_M : 0), Math.max(...xs) + (f.s ? GREEN_PAD_M : 0), Math.max(...ys) + (f.s ? GREEN_PAD_M : 0)] as [number, number, number, number] };
}));
/** The marked banks that reach into a rectangle (scene metres). */
export const bankFacingsIn = (r: readonly number[], toLocal: (lng: number, lat: number) => readonly number[]): BankFacing[] => place(toLocal).filter(f => f.box[0] < r[2] && f.box[2] > r[0] && f.box[1] < r[3] && f.box[3] > r[1]);
